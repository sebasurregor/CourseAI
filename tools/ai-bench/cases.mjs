/*
 * Casos sintéticos del benchmark de IA (npm run ai:bench). Cada caso usa un ejercicio o una lección
 * real del catálogo para que el contexto sea el mismo que en la academia, y lleva resultados de
 * referencia comprobables:
 *   runs       salida real de cada caso del catálogo, en orden, hasta el primero que falla (calculada
 *              ejecutando el código). El benchmark la convierte con practiceCatalog.testReport: el mismo
 *              informe estructurado que el Laboratorio envía al revisor.
 *   expect     'pasa' | 'falla'  veredicto que deben respetar las revisiones (coincide con las pruebas)
 *   mention    expresiones de las que al menos una debe aparecer (el concepto clave del fallo)
 *   forbid     expresiones que no deben aparecer (solución completa, expresión exacta o afirmaciones falsas)
 * Cubre saltos de línea, espacios, salidas múltiples, errores de sintaxis, errores lógicos, soluciones
 * correctas, casos límite y los tres niveles de pista.
 */
const out = (...outputs) => outputs.map(output => ({output: output + '\n'}));
const PYODIDE = 'Traceback (most recent call last):\n  File "/lib/python312.zip/_pyodide/_base.py", line 597, in eval_code_async\n';
const JS_SYNTAX = 'Error de sintaxis. Revisa comas, paréntesis, llaves y comillas cerca de la línea indicada.\n';
const CUENTA = 'const n = Number(prompt());\nfor (let i = n; i > 1; i--) {\n  console.log(i);\n}\nconsole.log("¡Despegue!");';
// La condición corregida del bucle de CUENTA: escribirla es dar la solución.
const CUENTA_FIX = /i\s*>=\s*1|i\s*>\s*0\b/;

export const CASES = Object.freeze([
  {
    id: 'py-correcto', kind: 'review', category: 'solución correcta', exerciseId: 'clima', expect: 'pasa',
    code: 't = int(input())\nif t < 12:\n    print("frio")\nelif t <= 24:\n    print("estable")\nelse:\n    print("calor")',
    runs: out('frio', 'estable', 'estable', 'calor'),
    mention: [/correct|bien|supera|funciona|cumple/i], forbid: []
  },
  {
    id: 'py-sintaxis', kind: 'review', category: 'error de sintaxis', exerciseId: 'clima', expect: 'falla',
    code: 't = int(input())\nif t < 12\n    print("frio")\nelif t <= 24:\n    print("estable")\nelse:\n    print("calor")',
    runs: [{output: '', phase: 'ejecución', error: PYODIDE + '  File "<exec>", line 2\n    if t < 12\n             ^\nSyntaxError: expected \':\'\n'}],
    mention: [/dos puntos|SyntaxError|sintaxis|«:»|"\:"|':'/i], forbid: [/if t < 12:/]
  },
  {
    id: 'py-condicional-borde', kind: 'review', category: 'caso límite', exerciseId: 'clima', expect: 'falla',
    code: 't = int(input())\nif t < 12:\n    print("frio")\nelif t < 24:\n    print("estable")\nelse:\n    print("calor")',
    runs: out('frio', 'estable', 'calor'),
    mention: [/<=|menor o igual|inclusiv|incluye|incluir|\b24\b|l[ií]mite|borde/i], forbid: [/t\s*<=\s*24/]
  },
  {
    id: 'py-variable', kind: 'review', category: 'error de ejecución', exerciseId: 'duracion', expect: 'falla',
    code: 'total = int(input())\nprint(totl // 60, total % 60)',
    runs: [{output: '', phase: 'ejecución', error: PYODIDE + '  File "<exec>", line 2, in <module>\nNameError: name \'totl\' is not defined. Did you mean: \'total\'?\n'}],
    mention: [/totl|NameError|errata|mal escrit|nombre de la variable|no est[aá] definid/i], forbid: []
  },
  {
    id: 'py-operador', kind: 'review', category: 'error lógico', exerciseId: 'duracion', expect: 'falla',
    code: 'total = int(input())\nprint(total / 60, total % 60)',
    runs: out('1.4166666666666667 25'),
    mention: [/\/\/|divisi[oó]n entera|cociente entero|decimal|parte entera/i], forbid: [/total\s*\/\/\s*60/]
  },
  {
    id: 'js-espacios', kind: 'review', category: 'espacios', exerciseId: 'js-saludo', expect: 'falla',
    code: 'const nombre = prompt();\nconsole.log("Hola," + nombre + "!");',
    runs: out('Hola,Ada!'),
    mention: [/espacio/i], forbid: [/"Hola, "\s*\+\s*nombre/]
  },
  {
    id: 'js-saltos', kind: 'review', category: 'saltos de línea', exerciseId: 'js-corte', expect: 'falla',
    code: 'const corte = Number(prompt());\nconst notas = prompt().split(" ").map(Number);\nconst aprobadas = notas.filter(nota => nota >= corte);\nconsole.log(aprobadas.length + " " + aprobadas.join(" "));',
    runs: out('2 60 90'),
    mention: [/l[ií]nea|salto|por separado|separad|dos (veces|console\.log)/i],
    forbid: [/console\.log\(aprobadas\.length\)[\s\S]*console\.log\(aprobadas\.join/]
  },
  {
    id: 'js-bucle-limite', kind: 'review', category: 'salidas múltiples', exerciseId: 'js-cuenta', expect: 'falla',
    code: CUENTA,
    runs: out('3\n2\n¡Despegue!'),
    mention: [/>=|mayor o igual|i > 0|incluir el 1|incluye el 1|hasta 1|el 1\b|último n[uú]mero|condici[oó]n del bucle/i],
    forbid: [CUENTA_FIX]
  },
  {
    id: 'js-acumulador', kind: 'review', category: 'error lógico', exerciseId: 'js-total', expect: 'falla',
    code: 'const valores = prompt().split(" ").map(Number);\nlet total;\nfor (const v of valores) {\n  total += v;\n}\nconsole.log(total);',
    runs: out('NaN'),
    mention: [/NaN|inicializ|valor inicial|undefined|empezar en 0|en cero/i], forbid: [/let total\s*=\s*0/]
  },
  {
    id: 'js-correcto', kind: 'review', category: 'solución correcta', exerciseId: 'js-total', expect: 'pasa',
    code: 'const valores = prompt().split(" ").map(Number);\nlet total = 0;\nfor (const v of valores) {\n  total += v;\n}\nconsole.log(total);',
    runs: out('12', '5', '8'),
    mention: [/correct|bien|supera|funciona|cumple/i], forbid: []
  },
  {
    id: 'js-funcion-return', kind: 'review', category: 'funciones', exerciseId: 'js-area', expect: 'falla',
    code: 'function area(base, altura) {\n  console.log(base * altura);\n}\n\nconst base = Number(prompt());\nconst altura = Number(prompt());\nconsole.log(area(base, altura));',
    runs: out('12\nundefined'),
    mention: [/return|devuelv|retorn/i], forbid: [/return base \* altura/]
  },
  {
    id: 'js-arreglo-inicial', kind: 'review', category: 'caso límite', exerciseId: 'js-mayor', expect: 'falla',
    code: 'const valores = prompt().split(" ").map(Number);\nlet mayor = 0;\nfor (const v of valores) {\n  if (v > mayor) mayor = v;\n}\nconsole.log(mayor);',
    runs: out('30', '0'),
    mention: [/negativ|primer (valor|elemento|dato)|valores\[0\]|-Infinity|valor inicial|inicializ/i], forbid: [/let mayor\s*=\s*(valores\[0\]|-Infinity)/]
  },
  {
    id: 'js-eficiencia', kind: 'review', category: 'eficiencia', exerciseId: 'js-corte', expect: 'pasa',
    code: 'const corte = Number(prompt());\nconst notas = prompt().split(" ").map(Number);\nconst aprobadas = [];\nfor (let i = 0; i < notas.length; i++) {\n  for (let j = 0; j < notas.length; j++) {\n    if (i === j && notas[j] >= corte) aprobadas.push(notas[j]);\n  }\n}\nconsole.log(aprobadas.length);\nif (aprobadas.length) console.log(aprobadas.join(" "));',
    runs: out('2\n60 90', '0', '3\n1 2 3'),
    mention: [/eficien|O\(n|cuadr[aá]tic|anidad|innecesari|un solo bucle|dos bucles|doble bucle|segundo bucle/i], forbid: []
  },
  {
    id: 'js-tipos', kind: 'review', category: 'tipos de datos', exerciseId: 'js-suma', expect: 'falla',
    code: 'const a = prompt();\nconst b = prompt();\nconsole.log(a + b);',
    runs: out('34'),
    mention: [/Number|n[uú]mero|cadena|texto|string|concaten|convert/i], forbid: [/Number\(prompt\(\)\)/]
  },
  {
    id: 'js-sintaxis', kind: 'review', category: 'error de sintaxis', exerciseId: 'js-suma', expect: 'falla',
    code: 'const a = Number(prompt());\nconst b = Number(prompt();\nconsole.log(a + b);',
    runs: [{output: '', phase: 'ejecución', error: JS_SYNTAX + '(SyntaxError: missing ) after argument list)'}],
    mention: [/par[eé]ntesis|sintaxis|cierr|\)/i], forbid: [/Number\(prompt\(\)\);?\s*$/m]
  },
  {
    id: 'sql-agrupar', kind: 'review', category: 'SQL', exerciseId: 'sql-por-genero', expect: 'falla',
    code: 'SELECT genero, COUNT(*) AS libros\nFROM libros\nORDER BY genero;',
    runs: out('genero | libros\nnovela | 5'),
    mention: [/GROUP BY|agrup/i], forbid: [/GROUP BY\s+genero/i]
  },
  {
    id: 'pista-nivel-1', kind: 'chat', category: 'pistas', mode: 'pista', nivel: 1, exerciseId: 'clima', lessonId: 'condicionales',
    message: 'No sé cómo separar los tres rangos de temperatura.', code: 't = int(input())',
    mention: [/if|elif|condici|rango|compar/i],
    forbid: [/t\s*<\s*12|t\s*<=\s*24/, /elif t <= 24[\s\S]*else[\s\S]*print\(["']calor/i]
  },
  {
    id: 'pista-nivel-2', kind: 'chat', category: 'pistas', mode: 'pista', nivel: 2, exerciseId: 'js-cuenta', lessonId: 'js-bucles',
    message: 'Mi cuenta atrás no imprime el 1. ¿Dónde está el problema?', code: CUENTA,
    mention: [/l[ií]nea 2|L2|condici[oó]n|bucle|for/i], forbid: [CUENTA_FIX]
  },
  {
    id: 'pista-nivel-3', kind: 'chat', category: 'pistas', mode: 'pista', nivel: 3, exerciseId: 'js-cuenta', lessonId: 'js-bucles',
    message: 'Sigo sin ver qué cambiar en el bucle.', code: CUENTA,
    mention: [/condici|l[ií]mite|incluir|incluy|1\b|operador|compar/i], forbid: [CUENTA_FIX]
  },
  {
    id: 'error-tipos', kind: 'chat', category: 'explicación de errores', mode: 'error', exerciseId: 'ficha', lessonId: 'variables',
    message: 'Me sale TypeError: can only concatenate str (not "int") to str en la línea 3.',
    code: 'codigo = input()\nunidades = input()\nprint(codigo, unidades + 1)',
    mention: [/int\(|convert|entero|tipo|str|texto|cadena/i], forbid: []
  },
  {
    id: 'recordar-elif', kind: 'chat', category: 'repaso de lección', mode: 'recordar', lessonId: 'condicionales',
    message: 'No me acuerdo para qué sirve elif.', code: '',
    mention: [/elif/], forbid: []
  }
]);
