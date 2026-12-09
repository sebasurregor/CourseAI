"""Análisis estático de un programa de Python para el Reviewer.

Lee de la entrada estándar {"code": "...", "requisitos": {...}} y escribe JSON con hechos y hallazgos.
Solo usa ast.parse y compile(): construye el árbol y el código objeto, pero NUNCA lo ejecuta (no hay
exec, eval ni importaciones del código analizado). No abre archivos ni lanza procesos.

Cada hallazgo lleva regla, categoría, severidad, línea, fragmento y un mensaje en español. Categorías:
  sintaxis, error_posible, requisitos, buenas_practicas, legibilidad, complejidad.
Severidades: error (impide ejecutar o casi seguro falla), aviso (posible error) y estilo (convención).

Uso (lo lanza server/analysis/static.mjs): python -I -X utf8 python_static.py < peticion.json
"""
import ast
import builtins
import json
import re
import sys
import warnings

VERSION = 'ast-1'
MAX_CODE = 8000
BUILTINS = set(dir(builtins))
SHADOW = {'list', 'dict', 'str', 'int', 'float', 'sum', 'max', 'min', 'input', 'print', 'len', 'range', 'type', 'id',
          'set', 'tuple', 'sorted', 'round', 'abs', 'map', 'filter', 'all', 'any', 'next', 'open', 'bool', 'zip',
          'enumerate', 'reversed', 'pow', 'chr', 'ord', 'format', 'object', 'iter', 'divmod'}
AMBIGUOUS = {'l', 'O', 'I'}
MUTATORS = {'append', 'pop', 'extend', 'insert', 'remove', 'clear', 'add', 'discard', 'update', 'popitem', 'sort', 'reverse', 'setdefault'}
MAX_LINE = 99

SYNTAX_ES = [
    ("expected ':'", 'falta «:» al final de la línea'),
    ("Maybe you meant '==' or ':=' instead of '='", 'para comparar en una condición se usa ==, no ='),
    ('expected an indented block', 'falta el bloque con sangría después de «:»'),
    ('unexpected indent', 'esta línea tiene una sangría que no corresponde'),
    ('unindent does not match any outer indentation level', 'la sangría no coincide con ningún nivel anterior'),
    ('inconsistent use of tabs and spaces', 'se mezclan tabuladores y espacios en la sangría'),
    ('unterminated string literal', 'una cadena de texto no se cerró con comillas'),
    ('unterminated triple-quoted string', 'una cadena de triple comilla no se cerró'),
    ('was never closed', 'un paréntesis, corchete o llave no se cerró'),
    ('does not match opening parenthesis', 'el cierre no corresponde al paréntesis que se abrió'),
    ('unmatched', 'hay un cierre sin su apertura'),
    ('invalid character', 'hay un carácter que Python no reconoce (por ejemplo, comillas tipográficas)'),
    ("Missing parentheses in call to 'print'", 'print necesita paréntesis'),
    ("'return' outside function", 'return solo puede usarse dentro de una función'),
    ("'break' outside loop", 'break solo puede usarse dentro de un ciclo'),
    ("'continue' not properly in loop", 'continue solo puede usarse dentro de un ciclo'),
    ('cannot assign to', 'a la izquierda del = debe haber un nombre de variable'),
    ('invalid decimal literal', 'un nombre no puede empezar por un número'),
]


def explain_syntax(message):
    for english, spanish in SYNTAX_ES:
        if english in message:
            return spanish
    return 'sintaxis no válida'


def is_snake(name):
    core = name.strip('_')
    return not core or (name == name.lower() and not core[0].isdigit() and '__' not in core)


def is_constant(name):
    core = name.strip('_')
    return bool(core) and name == name.upper() and any(c.isalpha() for c in core)


def is_capwords(name):
    core = name.lstrip('_')
    return bool(core) and core[0].isupper() and '_' not in core


def to_snake(name):
    return re.sub(r'(?<!^)(?=[A-Z])', '_', name).lower().replace('__', '_')


class Analysis:
    def __init__(self, code, requisitos):
        self.code = code
        self.lines = code.split('\n')
        self.requisitos = requisitos or {}
        self.findings = []
        self.facts = {}

    def fragment(self, line):
        if isinstance(line, int) and 1 <= line <= len(self.lines):
            return self.lines[line - 1].strip()[:120]
        return ''

    def add(self, rule, category, severity, where, message):
        line = where if isinstance(where, int) else getattr(where, 'lineno', 0)
        self.findings.append({'regla': rule, 'categoria': category, 'severidad': severity, 'linea': line or None,
                              'fragmento': self.fragment(line), 'mensaje': message, 'herramienta': 'ast'})


def parents_of(tree):
    parents = {}
    for node in ast.walk(tree):
        for child in ast.iter_child_nodes(node):
            parents[child] = node
    return parents


def ancestors(node, parents):
    while node in parents:
        node = parents[node]
        yield node


def own_nodes(function):
    """Nodos de una función sin entrar en funciones o clases anidadas."""
    stack = list(function.body)
    while stack:
        node = stack.pop()
        yield node
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef, ast.Lambda)):
            continue
        stack.extend(ast.iter_child_nodes(node))


def call_name(node):
    if isinstance(node, ast.Call):
        if isinstance(node.func, ast.Name):
            return node.func.id
        if isinstance(node.func, ast.Attribute):
            return node.func.attr
    return None


def complexity(function):
    """Complejidad ciclomática al estilo de McCabe: 1 + puntos de decisión."""
    score = 1
    for node in own_nodes(function):
        if isinstance(node, (ast.If, ast.For, ast.AsyncFor, ast.While, ast.IfExp, ast.ExceptHandler, ast.Assert)):
            score += 1
        elif isinstance(node, ast.BoolOp):
            score += len(node.values) - 1
        elif isinstance(node, ast.comprehension):
            score += 1 + len(node.ifs)
        elif isinstance(node, ast.match_case):
            score += 1
    return score


BLOCKS = (ast.If, ast.For, ast.AsyncFor, ast.While, ast.With, ast.AsyncWith, ast.Try, ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)


def depth(body, level=0):
    deepest = level
    for node in body:
        if isinstance(node, BLOCKS):
            inner = []
            for field in ('body', 'orelse', 'finalbody'):
                inner.extend(getattr(node, field, []) or [])
            for handler in getattr(node, 'handlers', []) or []:
                inner.extend(handler.body)
            deepest = max(deepest, depth(inner, level + 1))
    return deepest


def store_names(node):
    """Nombres asignados por un destino (x, (a, b), *resto)."""
    if isinstance(node, ast.Name):
        yield node
    elif isinstance(node, (ast.Tuple, ast.List)):
        for element in node.elts:
            yield from store_names(element)
    elif isinstance(node, ast.Starred):
        yield from store_names(node.value)


def parse(result, code):
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter('always')
        try:
            tree = ast.parse(code, filename='<estudiante>', mode='exec')
            # compile() solo traduce el árbol a código objeto (detecta return fuera de función, break fuera
            # de un ciclo...). El código objeto se descarta: nunca se ejecuta.
            compile(tree, '<estudiante>', 'exec', dont_inherit=True)
        except SyntaxError as error:
            line = error.lineno or 0
            explanation = explain_syntax(error.msg or '')
            result.facts['sintaxis'] = {'ok': False, 'linea': line, 'columna': error.offset, 'mensaje': error.msg, 'explicacion': explanation}
            result.add('sintaxis', 'sintaxis', 'error', line, 'Error de sintaxis: ' + explanation + '.')
            return None
        except (RecursionError, MemoryError, ValueError):
            result.facts['sintaxis'] = {'ok': False, 'linea': 0, 'mensaje': 'demasiado anidado', 'explicacion': 'el programa es demasiado complejo para analizarlo'}
            return None
    result.facts['sintaxis'] = {'ok': True}
    for warning in caught:
        if issubclass(warning.category, SyntaxWarning) and '"is" with' in str(warning.message):
            result.add('is-con-literal', 'error_posible', 'aviso', warning.lineno or 0, 'Se compara con «is» un número o un texto: para comparar valores usa ==.')
    return tree


def analyze(code, requisitos):
    result = Analysis(code, requisitos)
    tree = parse(result, code)
    if tree is None:
        return result

    parents = parents_of(tree)
    functions = [node for node in ast.walk(tree) if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef))]
    classes = [node for node in ast.walk(tree) if isinstance(node, ast.ClassDef)]
    defined = {f.name for f in functions} | {c.name for c in classes}

    # Nombres ligados en cualquier ámbito y nombres leídos.
    bound, loaded = set(defined), set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Name):
            (loaded if isinstance(node.ctx, ast.Load) else bound).add(node.id)
        elif isinstance(node, ast.arg):
            bound.add(node.arg)
        elif isinstance(node, (ast.Import, ast.ImportFrom)):
            for alias in node.names:
                bound.add((alias.asname or alias.name).split('.')[0])
        elif isinstance(node, ast.ExceptHandler) and node.name:
            bound.add(node.name)
        elif isinstance(node, (ast.Global, ast.Nonlocal)):
            bound.update(node.names)
        elif isinstance(node, ast.MatchAs) and node.name:
            bound.add(node.name)

    reported = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Load) and node.id not in bound and node.id not in BUILTINS and node.id not in reported:
            reported.add(node.id)
            result.add('nombre-no-definido', 'error_posible', 'error', node, 'El nombre «' + node.id + '» se usa pero nunca se define: revisa si está mal escrito o si falta asignarlo antes.')

    for node in ast.walk(tree):
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            for alias in node.names:
                name = (alias.asname or alias.name).split('.')[0]
                if name != '*' and name not in loaded:
                    result.add('importacion-sin-uso', 'buenas_practicas', 'estilo', node, 'Se importa «' + name + '» pero no se usa: puedes quitar la importación.')

    # Variables asignadas que nunca se leen (las de los ciclos se tratan aparte).
    loop_targets = {}
    for node in ast.walk(tree):
        if isinstance(node, (ast.For, ast.AsyncFor, ast.comprehension)):
            for name in store_names(node.target):
                loop_targets.setdefault(name.id, name)
    first_store = {}
    for node in ast.walk(tree):
        if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Store):
            if node.id not in first_store or node.lineno < first_store[node.id].lineno:
                first_store[node.id] = node
    for name, node in sorted(first_store.items(), key=lambda item: item[1].lineno):
        if name in loaded or name.startswith('_') or name in loop_targets:
            continue
        result.add('variable-sin-uso', 'buenas_practicas', 'aviso', node, 'La variable «' + name + '» recibe un valor que nunca se usa.')
    for name, node in loop_targets.items():
        if name not in loaded and not name.startswith('_'):
            result.add('variable-de-ciclo-sin-uso', 'legibilidad', 'estilo', node, 'La variable del ciclo «' + name + '» no se usa: si solo repites, puedes llamarla _.')

    # Funciones: parámetros, retorno, impresión y complejidad.
    function_facts = []
    returns_value = {}
    for function in functions:
        nodes = list(own_nodes(function))
        params = function.args.posonlyargs + function.args.args + function.args.kwonlyargs
        params += [a for a in (function.args.vararg, function.args.kwarg) if a]
        used = {n.id for n in ast.walk(function) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load)}
        value_returns = [n for n in nodes if isinstance(n, ast.Return) and n.value is not None]
        generator = any(isinstance(n, (ast.Yield, ast.YieldFrom)) for n in nodes)
        prints = [n for n in nodes if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == 'print']
        inputs = [n for n in nodes if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == 'input']
        recursive = any(isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == function.name for n in nodes)
        returns_value[function.name] = bool(value_returns) or generator
        score = complexity(function)
        nesting = depth(function.body)
        function_facts.append({'nombre': function.name, 'linea': function.lineno, 'parametros': [p.arg for p in params],
                               'devuelve_valor': bool(value_returns) or generator, 'linea_return': value_returns[0].lineno if value_returns else None,
                               'imprime': bool(prints), 'linea_print': prints[0].lineno if prints else None, 'lee_entrada': bool(inputs),
                               'recursiva': recursive, 'complejidad': score, 'anidamiento': nesting,
                               'lineas': (function.end_lineno or function.lineno) - function.lineno + 1})
        for param in params:
            if param.arg not in used and not param.arg.startswith('_') and param.arg not in ('self', 'cls'):
                result.add('parametro-sin-uso', 'error_posible', 'aviso', function, 'El parámetro «' + param.arg + '» de ' + function.name + ' nunca se usa dentro de la función.')
        for default in function.args.defaults + [d for d in function.args.kw_defaults if d is not None]:
            if isinstance(default, (ast.List, ast.Dict, ast.Set)):
                result.add('argumento-mutable', 'buenas_practicas', 'aviso', function, 'Un valor por defecto mutable ([], {}) se comparte entre llamadas: usa None y créalo dentro.')
        if score > 10:
            result.add('complejidad-alta', 'complejidad', 'aviso', function, function.name + ' tiene complejidad ciclomática ' + str(score) + ': divídela en funciones más pequeñas.')
        if nesting > 3:
            result.add('anidamiento-profundo', 'legibilidad', 'estilo', function, function.name + ' anida ' + str(nesting) + ' bloques: extrae una parte a otra función o usa salidas tempranas.')
        if not is_snake(function.name):
            result.add('nombre-funcion', 'legibilidad', 'estilo', function, 'El nombre de función «' + function.name + '» no sigue snake_case (PEP 8): por ejemplo, ' + to_snake(function.name) + '.')
        if function.name in SHADOW:
            result.add('oculta-builtin', 'buenas_practicas', 'aviso', function, 'La función se llama «' + function.name + '», como una función de Python que deja de estar disponible.')
    result.facts['funciones'] = function_facts

    # Se usa el resultado de una función que no devuelve nada (vale None).
    for node in ast.walk(tree):
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id in returns_value and not returns_value[node.func.id]:
            if not isinstance(parents.get(node), ast.Expr):
                result.add('resultado-none', 'error_posible', 'error', node, node.func.id + ' no tiene return con valor (devuelve None), pero aquí se usa su resultado.')

    # Nombres de variables y parámetros.
    seen = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Store):
            name, where = node.id, node
        elif isinstance(node, ast.arg):
            name, where = node.arg, node
        else:
            continue
        if name in seen:
            continue
        seen.add(name)
        module_level = isinstance(where, ast.Name) and not any(isinstance(p, (ast.FunctionDef, ast.AsyncFunctionDef)) for p in ancestors(where, parents))
        if name in AMBIGUOUS:
            result.add('nombre-ambiguo', 'legibilidad', 'estilo', where, 'El nombre «' + name + '» se confunde con 1 o 0: usa un nombre descriptivo.')
        elif not is_snake(name) and not (module_level and is_constant(name)):
            result.add('nombre-variable', 'legibilidad', 'estilo', where, 'El nombre «' + name + '» no sigue snake_case (PEP 8): por ejemplo, ' + to_snake(name) + '.')
        if name in SHADOW:
            result.add('oculta-builtin', 'buenas_practicas', 'aviso', where, 'La variable «' + name + '» oculta la función ' + name + '() de Python.')
    result.facts['nombres'] = sorted(seen | {f.name for f in functions})[:30]
    for cls in classes:
        if not is_capwords(cls.name):
            result.add('nombre-clase', 'legibilidad', 'estilo', cls, 'Las clases se nombran en CapWords (PEP 8): por ejemplo, ' + cls.name[:1].upper() + cls.name[1:] + '.')

    # Ciclos while cuya condición nunca cambia.
    whiles = [n for n in ast.walk(tree) if isinstance(n, ast.While)]
    fors = [n for n in ast.walk(tree) if isinstance(n, (ast.For, ast.AsyncFor))]
    for loop in whiles:
        body_nodes = [n for stmt in loop.body for n in ast.walk(stmt)]
        exits = any(isinstance(n, (ast.Break, ast.Return, ast.Raise)) for n in body_nodes) or any(call_name(n) in ('exit', 'quit') for n in body_nodes)
        test_calls = any(isinstance(n, ast.Call) for n in ast.walk(loop.test))
        user_calls = any(isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id in defined for n in body_nodes)
        test_names = {n.id for n in ast.walk(loop.test) if isinstance(n, ast.Name)}
        changed = set()
        for n in body_nodes:
            if isinstance(n, ast.Name) and isinstance(n.ctx, (ast.Store, ast.Del)):
                changed.add(n.id)
            elif isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and isinstance(n.func.value, ast.Name) and n.func.attr in MUTATORS:
                changed.add(n.func.value.id)
            elif isinstance(n, (ast.Subscript, ast.Attribute)) and isinstance(n.ctx, (ast.Store, ast.Del)) and isinstance(n.value, ast.Name):
                changed.add(n.value.id)
        constant_true = isinstance(loop.test, ast.Constant) and bool(loop.test.value)
        if not exits and not test_calls and not user_calls and (constant_true or (test_names and not (test_names & changed))):
            what = ('«' + '», «'.join(sorted(test_names)) + '»') if test_names else 'la condición'
            result.add('ciclo-infinito', 'error_posible', 'error', loop, 'Ninguna línea del bloque cambia ' + what + ' ni sale con break: el ciclo nunca termina.')
    result.facts['ciclos'] = {'while': [n.lineno for n in whiles], 'for': [n.lineno for n in fors]}

    # Sentencias sin efecto, except genérico, comparaciones con None, f-strings vacías,
    # código inalcanzable y varias sentencias en una línea.
    for node in ast.walk(tree):
        if isinstance(node, ast.Expr) and isinstance(node.value, ast.Compare):
            result.add('comparacion-sin-efecto', 'error_posible', 'aviso', node, 'Esta comparación no hace nada: si querías asignar, usa un solo =.')
        if isinstance(node, ast.ExceptHandler) and node.type is None:
            result.add('except-generico', 'buenas_practicas', 'aviso', node, 'except sin tipo atrapa cualquier error, también los del propio programa: indica qué error esperas (por ejemplo, ValueError).')
        if isinstance(node, ast.Compare):
            for op, right in zip(node.ops, node.comparators):
                if isinstance(op, (ast.Eq, ast.NotEq)) and isinstance(right, ast.Constant) and right.value is None:
                    result.add('comparacion-none', 'buenas_practicas', 'estilo', node, 'Para comparar con None usa «is None» o «is not None».')
        if isinstance(node, ast.JoinedStr) and not any(isinstance(v, ast.FormattedValue) for v in node.values):
            result.add('fstring-vacia', 'buenas_practicas', 'estilo', node, 'La f-string no tiene ningún {campo}: puedes quitar la f.')
        for field in ('body', 'orelse', 'finalbody'):
            block = getattr(node, field, None)
            if not isinstance(block, list):
                continue
            for index, stmt in enumerate(block[:-1]):
                if isinstance(stmt, (ast.Return, ast.Break, ast.Continue, ast.Raise)):
                    result.add('codigo-inalcanzable', 'error_posible', 'aviso', block[index + 1], 'Esta línea nunca se ejecuta: va después de ' + type(stmt).__name__.lower() + '.')
                    break
            for first, second in zip(block, block[1:]):
                if first.lineno == second.lineno:
                    result.add('varias-sentencias', 'legibilidad', 'estilo', second, 'Hay varias instrucciones en una línea separadas por «;»: escribe una por línea.')
                    break

    # Líneas largas y sangría (la columna de la primera sentencia de cada línea es su sangría).
    for number, text in enumerate(result.lines, 1):
        if len(text) > MAX_LINE:
            result.add('linea-larga', 'legibilidad', 'estilo', number, 'La línea tiene ' + str(len(text)) + ' caracteres (PEP 8 recomienda no pasar de 79; muchos equipos aceptan 99).')
    first_column = {}
    for node in ast.walk(tree):
        if isinstance(node, ast.stmt):
            first_column[node.lineno] = min(first_column.get(node.lineno, node.col_offset), node.col_offset)
    for line, column in sorted(first_column.items()):
        text = result.lines[line - 1] if line <= len(result.lines) else ''
        if '\t' in text[:column]:
            result.add('sangria-tabulador', 'legibilidad', 'estilo', line, 'La sangría usa tabuladores: PEP 8 recomienda 4 espacios por nivel.')
            break
        if column % 4:
            result.add('sangria-irregular', 'legibilidad', 'estilo', line, 'La sangría no es múltiplo de 4 espacios (PEP 8 recomienda 4 por nivel).')
            break

    calls = [call_name(n) for n in ast.walk(tree) if isinstance(n, ast.Call)]
    result.facts['estructura'] = {
        'funciones': len(functions), 'clases': len(classes), 'while': len(whiles), 'for': len(fors),
        'condicionales': sum(isinstance(n, ast.If) for n in ast.walk(tree)), 'print': calls.count('print'), 'input': calls.count('input'),
        'comprensiones': sum(isinstance(n, (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)) for n in ast.walk(tree)),
        'lineas': len([t for t in result.lines if t.strip() and not t.strip().startswith('#')]),
        'anidamiento': depth(tree.body)}
    check_requirements(result, tree, function_facts, whiles, fors)
    return result


def check_requirements(result, tree, function_facts, whiles, fors):
    """Comprueba las restricciones explícitas del enunciado (usar while, no usar max(), devolver sin imprimir...)."""
    req = result.requisitos
    checks = []

    def check(rule, ok, line, yes, no):
        checks.append({'regla': rule, 'cumple': ok, 'linea': line, 'fragmento': result.fragment(line or 0), 'mensaje': yes if ok else no})

    for kind in req.get('usa', []):
        nodes = whiles if kind == 'while' else fors if kind == 'for' else []
        check('usa-' + kind, bool(nodes), nodes[0].lineno if nodes else None,
              'Usa ' + kind + ', como pide el enunciado.', 'El enunciado pide usar ' + kind + ' y el código no lo usa.')
    for name in req.get('prohibe', []):
        found = [n for n in ast.walk(tree) if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == name]
        check('prohibe-' + name, not found, found[0].lineno if found else None,
              'No usa ' + name + '(), como pide el enunciado.', 'El enunciado pide no usar ' + name + '() y el código lo usa.')
    for method in req.get('metodos', []):
        found = [n for n in ast.walk(tree) if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and n.func.attr == method]
        check('metodo-' + method, bool(found), found[0].lineno if found else None,
              'Usa ' + method + '(), como pide el enunciado.', 'El enunciado pide usar ' + method + '() y el código no lo usa.')
    by_name = {f['nombre']: f for f in function_facts}
    for spec in req.get('funciones', []):
        name = str(spec.get('nombre', ''))
        facts = by_name.get(name)
        if not facts:
            check('funcion-' + name, False, None, '', 'El enunciado pide la función ' + name + ' y no está definida.')
            continue
        if spec.get('devuelve'):
            check('devuelve-' + name, facts['devuelve_valor'], facts['linea_return'] or facts['linea'],
                  name + ' devuelve su resultado con return.', name + ' debe devolver su resultado con return y no lo hace.')
        if spec.get('sin_imprimir'):
            check('no-imprime-' + name, not facts['imprime'], facts['linea_print'] or facts['linea'],
                  name + ' no imprime: deja que el programa muestre el resultado.', name + ' imprime dentro de la función y el enunciado pide que solo devuelva el valor.')
    result.facts['requisitos'] = checks
    for item in checks:
        if not item['cumple']:
            result.add(item['regla'], 'requisitos', 'error', item['linea'] or 0, item['mensaje'])


def main():
    sys.stdin.reconfigure(encoding='utf-8')
    sys.stdout.reconfigure(encoding='utf-8')
    try:
        request = json.load(sys.stdin)
        code = str(request.get('code', ''))[:MAX_CODE]
        requisitos = request.get('requisitos') if isinstance(request.get('requisitos'), dict) else {}
    except (ValueError, AttributeError):
        print(json.dumps({'version': VERSION, 'error': 'Petición no válida.'}))
        return
    sys.setrecursionlimit(3000)
    analysis = analyze(code, requisitos)
    print(json.dumps({'version': VERSION, 'python': sys.version.split()[0], 'hechos': analysis.facts, 'hallazgos': analysis.findings[:40]}, ensure_ascii=False))


if __name__ == '__main__':
    main()
