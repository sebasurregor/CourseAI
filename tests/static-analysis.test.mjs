/* Análisis estático del Reviewer (server/analysis) y revisión híbrida (server/ai/review.mjs):
   - el analizador nunca ejecuta el código ni toca el disco, y detecta sintaxis, nombres, variables e
     importaciones sin uso, ciclos que no terminan, funciones sin return y restricciones del enunciado;
   - las soluciones de referencia de los 28 talleres de Python no producen errores ni incumplimientos;
   - la revisión combina pruebas, herramienta e IA sin inventar niveles y retira las afirmaciones de la IA
     que contradicen hechos comprobados;
   - el navegador valida lo que recibe y la terminal recorta las salidas enormes.
   Si no hay Python en el equipo, las pruebas del analizador se omiten; las de la revisión usan hechos fijos. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readdirSync, rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import os from 'node:os';
import path from 'node:path';
import {createStaticAnalyzer, findPython, fromRuff} from '../server/analysis/static.mjs';
import {contradictsStatic, finalizeReview, reviewLinks, reviewMessages, staticSummary} from '../server/ai/review.mjs';
import {exerciseContext} from '../server/ai/context.mjs';

const require = createRequire(import.meta.url);
const catalog = require('../assets/js/practice-catalog.js');
const core = require('../assets/js/tutor-core.js');

const PYTHON = findPython();
const skip = PYTHON ? false : 'No hay intérprete de Python en este equipo.';
const analyzer = createStaticAnalyzer({});
const analyze = (code, checks = {}) => analyzer.analyze({language: 'python', code, checks});
const rules = result => result.hallazgos.map(item => item.regla);

const PROMEDIO = {funciones: [{nombre: 'promedio', devuelve: true, sin_imprimir: true}]};
const PROGRAM = '\n\n\nx = int(input())\ny = int(input())\nz = int(input())\nprint(round(promedio(x, y, z), 1))';
const CORRECT = 'def promedio(a, b, c):\n    return (a + b + c) / 3' + PROGRAM;
const PRINTS = 'def promedio(a, b, c):\n    print((a + b + c) / 3)' + PROGRAM;
const SYNTAX = 'def promedio(a, b, c)\n    return (a + b + c) / 3' + PROGRAM;

test('el analizador no ejecuta el código ni escribe en el disco', {skip}, async () => {
  const sandbox = mkdtempSync(path.join(os.tmpdir(), 'roadcode-estatico-'));
  const marker = path.join(sandbox, 'ejecutado.txt').replaceAll('\\', '/');
  try {
    const started = Date.now();
    // Si se ejecutara: imprimiría (y rompería el JSON), crearía un archivo, lanzaría un proceso o no terminaría.
    const result = await analyze(`import os\nprint("EJECUTADO")\nopen("${marker}", "w").write("x")\nos.system("echo hola")\nwhile True:\n    pass`);
    assert.ok(result, 'el analizador responde con JSON válido');
    assert.equal(result.hechos.sintaxis.ok, true);
    assert.ok(Date.now() - started < 4000, 'un ciclo infinito no bloquea el análisis');
    assert.equal(existsSync(marker), false);
    assert.deepEqual(readdirSync(sandbox), []);
    assert.ok(rules(result).includes('ciclo-infinito'));
  } finally {
    rmSync(sandbox, {recursive: true, force: true});
  }
});

test('detecta errores de sintaxis con línea y explicación en español', {skip}, async () => {
  const result = await analyze(SYNTAX, PROMEDIO);
  assert.deepEqual([result.hechos.sintaxis.ok, result.hechos.sintaxis.linea], [false, 1]);
  assert.match(result.hechos.sintaxis.explicacion, /falta «:»/);
  assert.equal(result.hallazgos[0].categoria, 'sintaxis');
  const outside = await analyze('x = 1\nreturn x');
  assert.match(outside.hechos.sintaxis.explicacion, /return solo puede usarse dentro de una función/);
});

test('comprueba funciones, return e impresión según el enunciado', {skip}, async () => {
  const good = await analyze(CORRECT, PROMEDIO);
  assert.ok(good.hechos.requisitos.every(check => check.cumple));
  assert.equal(good.hechos.funciones[0].devuelve_valor, true);
  assert.deepEqual(good.hallazgos.filter(item => item.severidad === 'error'), []);
  const bad = await analyze(PRINTS, PROMEDIO);
  assert.deepEqual(bad.hechos.requisitos.map(check => [check.regla, check.cumple]), [['devuelve-promedio', false], ['no-imprime-promedio', false]]);
  assert.ok(rules(bad).includes('resultado-none'));
  const missing = await analyze('x = 1\nprint(x)', PROMEDIO);
  assert.equal(missing.hechos.requisitos[0].regla, 'funcion-promedio');
  const loops = await analyze('n = int(input())\nfor i in range(0, n + 1, 2):\n    print(i)', {usa: ['while']});
  assert.equal(loops.hechos.requisitos[0].cumple, false);
  const forbidden = await analyze('n = input()\nprint(len(str(n)))', {prohibe: ['str', 'len']});
  assert.deepEqual(forbidden.hechos.requisitos.map(check => check.cumple), [false, false]);
  const methods = await analyze('n = input().split()\nn = n[1:] + n[:1]\nprint(" ".join(n))', {metodos: ['pop', 'append']});
  assert.deepEqual(methods.hechos.requisitos.map(check => check.cumple), [false, false]);
});

test('separa posibles errores de convenciones de estilo', {skip}, async () => {
  const result = await analyze('import math\nMiValor = 3\nl = [1, 2]\nfor i in range(3): print("x"); total = 0\nprint(n)\nif l == None:\n  pass\ntry:\n    pass\nexcept:\n    pass');
  const by = Object.fromEntries(result.hallazgos.map(item => [item.regla, item]));
  for (const rule of ['importacion-sin-uso', 'variable-sin-uso', 'nombre-variable', 'nombre-ambiguo', 'varias-sentencias', 'comparacion-none', 'except-generico', 'sangria-irregular']) {
    assert.ok(by[rule], 'falta la regla ' + rule);
    assert.notEqual(by[rule].categoria, 'error_posible', rule + ' es una convención, no un error');
  }
  assert.equal(by['nombre-no-definido'].severidad, 'error');
  assert.equal(by['nombre-no-definido'].linea, 5);
  assert.equal(by['nombre-variable'].mensaje.includes('mi_valor'), true);
  // Python admite letras con tilde: «año» sigue snake_case.
  assert.ok(!rules(await analyze('año = 2026\nprint(año)')).includes('nombre-variable'));
});

test('mide la complejidad de las funciones y detecta ciclos que no terminan', {skip}, async () => {
  const branches = Array.from({length: 11}, (_, i) => '    if n == ' + i + ':\n        return ' + i).join('\n');
  const complex = await analyze('def clasifica(n):\n' + branches + '\n    return -1\n\n\nprint(clasifica(int(input())))');
  assert.equal(complex.hechos.funciones[0].complejidad, 12);
  assert.ok(rules(complex).includes('complejidad-alta'));
  assert.ok(rules(await analyze('n = int(input())\nwhile n > 0:\n    print(n)')).includes('ciclo-infinito'));
  // Si el bloque cambia la condición o sale con break, no hay aviso.
  assert.ok(!rules(await analyze('n = int(input())\nwhile n > 0:\n    n = n - 1')).includes('ciclo-infinito'));
  assert.ok(!rules(await analyze('while True:\n    if input() == "FIN":\n        break')).includes('ciclo-infinito'));
});

test('las soluciones de referencia de Python no tienen errores ni incumplen el enunciado', {skip}, async () => {
  const python = catalog.original.filter(p => catalog.languagesFor(p)[0] === 'python');
  assert.equal(python.length, 81);
  for (const p of python) {
    const result = await analyze(p.solution, p.checks || {});
    assert.equal(result.hechos.sintaxis.ok, true, p.id);
    assert.deepEqual(result.hallazgos.filter(item => item.severidad === 'error' || item.categoria === 'requisitos').map(item => item.regla), [], p.id);
    assert.ok((result.hechos.requisitos || []).every(check => check.cumple), p.id);
  }
  // Los talleres con restricciones explícitas las declaran; el código inicial de las funciones aún no devuelve nada.
  assert.deepEqual(python.filter(p => p.checks).map(p => p.id).sort(), ['buscar-codigo-ordenado', 'contar-pares', 'digitos', 'lectura-mayor', 'limites-de-recorrido', 'lotes-envio', 'mayor-de-tres', 'pares-hasta', 'promedio-func', 'rotar', 'saludo-func']);
  const starter = await analyze(catalog.starterFor(catalog.exercises.get('saludo-func'), 'python'), catalog.exercises.get('saludo-func').checks);
  assert.ok(rules(starter).includes('devuelve-saludo'));
});

test('Ruff es opcional: su salida se traduce sin duplicar lo que ya detecta ast', () => {
  const code = 'import os\nx=1';
  const existing = [{regla: 'importacion-sin-uso', linea: 1}];
  const items = [{code: 'F401', message: '`os` imported but unused', location: {row: 1, column: 8}},
    {code: 'E225', message: 'Missing whitespace around operator', location: {row: 2, column: 2}}, {code: '<script>', location: {row: 1}}];
  const found = fromRuff(items, code, existing);
  assert.deepEqual(found.map(item => [item.regla, item.categoria, item.severidad, item.linea, item.herramienta]), [['E225', 'legibilidad', 'estilo', 2, 'ruff']]);
  assert.equal(found[0].fragmento, 'x=1');
  assert.deepEqual(fromRuff('no es una lista', code), []);
  assert.equal(createStaticAnalyzer({ruff: path.join(os.tmpdir(), 'no-existe-ruff.exe')}).ruff, false);
});

/* Hechos fijos (como los que produce el analizador) para probar la revisión sin depender de Python. */
const facts = ({ok = true, devuelve = true, imprime = false, requisitos = [], hallazgos = [], nombres = ['a', 'promedio']} = {}) => ({
  version: 'ast-1', python: '3.12', herramientas: [{id: 'ast', nombre: 'Python ast', version: 'Python 3.12'}],
  hechos: {sintaxis: ok ? {ok: true} : {ok: false, linea: 1, explicacion: 'falta «:» al final de la línea'}, nombres,
    funciones: ok ? [{nombre: 'promedio', linea: 1, devuelve_valor: devuelve, linea_return: devuelve ? 2 : null, imprime, linea_print: imprime ? 2 : null, complejidad: 1, lineas: 2}] : [],
    requisitos}, hallazgos});
const generation = review => ({doneReason: 'stop', text: JSON.stringify(review)});
const HALLUCINATED = {
  resumen: 'El código no devuelve el valor esperado.', bien: ['Lee las tres notas.'],
  mejorar: ['L1: La función debe devolver el valor, no imprimirlo.', 'L7: Redondea a un decimal antes de imprimir.'],
  siguiente_paso: 'Cambia el print por un return en la función.', pregunta: '¿Qué pasa si las tres notas son 0?',
  criterios: {
    requisitos: {nivel: 'no_cumple', linea: 1, fragmento: 'def promedio(a, b, c):', explicacion: 'La función no devuelve el resultado que pide el enunciado.'},
    legibilidad: {nivel: 'no_evaluable', linea: 0, fragmento: '', explicacion: ''},
    eficiencia: {nivel: 'no_evaluable', linea: 0, fragmento: '', explicacion: ''},
    buenas_practicas: {nivel: 'no_evaluable', linea: 0, fragmento: '', explicacion: ''}
  }
};
const passing = {passed: 3, total: 3, origen: 'navegador', detail: ''};
const failing = {passed: 0, total: 3, origen: 'navegador', detail: '✗ Caso 1'};
const levels = review => Object.fromEntries(review.criterios.map(item => [item.id, item.nivel + '/' + item.fuente]));
const OK_CHECKS = [{regla: 'devuelve-promedio', cumple: true, linea: 2, fragmento: 'return (a + b + c) / 3', mensaje: 'promedio devuelve su resultado con return.'},
  {regla: 'no-imprime-promedio', cumple: true, linea: 1, fragmento: 'def promedio(a, b, c):', mensaje: 'promedio no imprime: deja que el programa muestre el resultado.'}];

test('la revisión retira las afirmaciones de la IA que contradicen el análisis estático', () => {
  const analysis = facts({requisitos: OK_CHECKS});
  const review = finalizeReview(generation(HALLUCINATED), passing, CORRECT, analysis);
  assert.equal(review.resumen, 'Tu código supera los 3 casos de prueba.');
  assert.deepEqual(review.mejorar, ['L7: Redondea a un decimal antes de imprimir.']);
  assert.doesNotMatch(review.siguientePaso, /return/);
  // requisitos: la afirmación falsa de la IA se rechaza y la herramienta aporta la evidencia comprobada.
  assert.deepEqual(levels(review), {correccion: 'cumple/pruebas', requisitos: 'cumple/estatico', legibilidad: 'cumple/estatico', eficiencia: 'no_evaluable/ia', buenas_practicas: 'cumple/estatico'});
  const requisitos = review.criterios.find(item => item.id === 'requisitos');
  assert.deepEqual([requisitos.linea, requisitos.fragmento], [2, 'return (a + b + c) / 3']);
  // Sin análisis estático no hay evidencia de la herramienta: «no devuelve» contradice las pruebas superadas,
  // así que el criterio de la IA se rechaza y queda no evaluable (no se inventa un nivel).
  const before = finalizeReview(generation(HALLUCINATED), passing, CORRECT);
  assert.deepEqual(levels(before), {correccion: 'cumple/pruebas', requisitos: 'no_evaluable/ia', legibilidad: 'no_evaluable/ia', eficiencia: 'no_evaluable/ia', buenas_practicas: 'no_evaluable/ia'});
});

test('una función que imprime en lugar de devolver incumple los requisitos según la herramienta', () => {
  const requisitos = [{regla: 'devuelve-promedio', cumple: false, linea: 1, fragmento: 'def promedio(a, b, c):', mensaje: 'promedio debe devolver su resultado con return y no lo hace.'},
    {regla: 'no-imprime-promedio', cumple: false, linea: 2, fragmento: 'print((a + b + c) / 3)', mensaje: 'promedio imprime dentro de la función y el enunciado pide que solo devuelva el valor.'}];
  const analysis = facts({devuelve: false, imprime: true, requisitos, hallazgos: [{regla: 'resultado-none', categoria: 'error_posible', severidad: 'error', linea: 8, fragmento: 'print(round(promedio(x, y, z), 1))', mensaje: 'promedio no tiene return con valor (devuelve None), pero aquí se usa su resultado.', herramienta: 'ast'}]});
  const review = finalizeReview(generation(HALLUCINATED), failing, PRINTS, analysis);
  // Aquí la IA acierta: «debe devolver el valor» es coherente con los hechos y se conserva.
  assert.ok(review.mejorar.some(item => /devolver/.test(item)));
  const item = review.criterios.find(criterion => criterion.id === 'requisitos');
  assert.deepEqual([item.nivel, item.fuente, item.linea, item.convencion], ['no_cumple', 'estatico', 1, false]);
  assert.match(item.explicacion, /y 1 restricción más/);
  assert.equal(review.criterios.find(criterion => criterion.id === 'correccion').nivel, 'no_cumple');
  // Con un error posible y restricciones incumplidas, la herramienta no da por buenas las buenas prácticas
  // solo porque no encontró hallazgos de estilo: se queda el nivel de la IA (aquí, no evaluable).
  assert.equal(levels(review).buenas_practicas, 'no_evaluable/ia');
  assert.equal(levels(review).legibilidad, 'cumple/estatico');
  const summary = staticSummary(analysis);
  assert.deepEqual(summary.errores.map(error => error.regla), ['resultado-none']);
  assert.deepEqual(summary.requisitos.map(check => check.cumple), [false, false]);
  assert.equal(summary.origen, 'servidor');
});

test('con un error de sintaxis se comprueba la línea citada y no se califica el estilo', () => {
  const analysis = facts({ok: false, hallazgos: [{regla: 'sintaxis', categoria: 'sintaxis', severidad: 'error', linea: 1, fragmento: 'def promedio(a, b, c)', mensaje: 'Error de sintaxis: falta «:» al final de la línea.', herramienta: 'ast'}]});
  assert.equal(contradictsStatic('Falta el return en la línea 2.', analysis, SYNTAX), true);
  assert.equal(contradictsStatic('Falta «:» en la línea 1.', analysis, SYNTAX), false);
  const review = finalizeReview(generation({...HALLUCINATED, mejorar: ['L1: falta «:» al final de la definición.', 'Falta el return en la línea 2.']}), failing, SYNTAX, analysis);
  assert.deepEqual(review.mejorar, ['L1: falta «:» al final de la definición.']);
  assert.deepEqual(review.criterios.filter(item => item.fuente === 'estatico'), []);
  assert.equal(staticSummary(analysis).sintaxis.linea, 1);
});

test('las convenciones de estilo bajan la legibilidad a «mejorable» sin tocar la corrección', () => {
  const analysis = facts({requisitos: OK_CHECKS, hallazgos: [{regla: 'nombre-variable', categoria: 'legibilidad', severidad: 'estilo', linea: 5, fragmento: 'notaUno = int(input())', mensaje: 'El nombre «notaUno» no sigue snake_case (PEP 8): por ejemplo, nota_uno.', herramienta: 'ast'}]});
  const review = finalizeReview(generation({...HALLUCINATED, criterios: {...HALLUCINATED.criterios, requisitos: {nivel: 'no_evaluable', linea: 0, fragmento: '', explicacion: ''}}}), passing, CORRECT, analysis);
  const legibility = review.criterios.find(item => item.id === 'legibilidad');
  assert.deepEqual([legibility.nivel, legibility.fuente, legibility.convencion, legibility.linea], ['mejorable', 'estatico', true, 5]);
  assert.equal(review.criterios.find(item => item.id === 'correccion').nivel, 'cumple');
  assert.deepEqual(staticSummary(analysis).convenciones.map(item => item.regla), ['nombre-variable']);
  assert.deepEqual(staticSummary(analysis).errores, []);
  // Sin nombres que evaluar, la legibilidad no se da por buena solo porque no hubo hallazgos.
  const bare = finalizeReview(generation(HALLUCINATED), passing, 'print(input())', facts({nombres: [], requisitos: []}));
  assert.equal(bare.criterios.find(item => item.id === 'legibilidad').nivel, 'no_evaluable');
});

test('el modelo recibe los hechos del análisis estático como datos', () => {
  const messages = reviewMessages({exercise: exerciseContext('promedio-func'), code: CORRECT, objective: passing, analysis: facts({requisitos: OK_CHECKS})});
  assert.match(messages[0].content, /no los contradigas/);
  assert.match(messages[1].content, /Función promedio \(L1\): devuelve un valor con return \(L2\); no imprime\./);
  assert.match(messages[1].content, /Cumple: promedio devuelve su resultado con return\./);
  assert.doesNotMatch(reviewMessages({exercise: exerciseContext('promedio-func'), code: CORRECT, objective: passing}).at(1).content, /Análisis estático/);
  assert.deepEqual(exerciseContext('promedio-func').checks, PROMEDIO);
});

test('la actividad recomendada depende de las pruebas y las referencias tienen huella verificada', () => {
  const exercise = exerciseContext('promedio-func');
  assert.equal(reviewLinks(exercise, null, null).siguiente.tipo, 'editor');
  const review = reviewLinks(exercise, null, failing);
  assert.deepEqual(review.siguiente, {tipo: 'leccion', id: 'funciones', titulo: review.leccion.titulo, motivo: 'Aún falla algún caso: repasa la idea clave y vuelve al editor.'});
  const next = reviewLinks(exercise, null, passing).siguiente;
  assert.deepEqual([next.tipo, next.id], ['ejercicio', 'contar-pares']);
  // El último taller de un tema lleva a la siguiente lección del mismo lenguaje.
  const last = reviewLinks(exerciseContext('mayor-de-tres'), null, passing).siguiente;
  assert.deepEqual([last.tipo, last.id], ['leccion', 'listas']);
  const links = reviewLinks(exercise, null, passing);
  assert.ok(links.referencias.length >= 1);
  for (const ref of links.referencias) assert.ok(ref.titulo && ref.donde && Number.isInteger(ref.pagina));
});

test('el navegador valida el análisis estático, la puntuación y los enlaces recibidos', () => {
  const event = core.parseEvent(JSON.stringify({type: 'static', estatico: {herramientas: [{id: 'ast', nombre: 'Python ast'}], sintaxis: {ok: false, linea: 'x', explicacion: 'falta «:»'},
    errores: [{regla: 'ciclo-infinito', severidad: 'peligro', linea: 3, mensaje: 'No termina.'}, {mensaje: 7}], convenciones: [], requisitos: [{cumple: 'sí', mensaje: 'Usa while.'}]}}));
  assert.deepEqual(event.estatico.sintaxis, {ok: false, linea: null, explicacion: 'falta «:»'});
  assert.deepEqual(event.estatico.errores.map(item => [item.regla, item.severidad, item.linea]), [['ciclo-infinito', 'estilo', 3]]);
  assert.equal(event.estatico.requisitos[0].cumple, false);
  assert.equal(core.parseEvent('{"type":"static","estatico":[]}'), null);
  // Puntuación: solo los criterios con evidencia; ninguno evaluado → sin nota.
  const criterios = ['cumple', 'mejorable', 'no_cumple', 'no_evaluable', 'cumple'].map(nivel => ({nivel}));
  assert.deepEqual(core.score(criterios), {evaluados: 4, total: 5, cobertura: 80, puntos: 63});
  assert.deepEqual(core.score([{nivel: 'no_evaluable'}]), {evaluados: 0, total: 1, cobertura: 0, puntos: null});
  const review = core.review({criterios: [{id: 'legibilidad', nivel: 'mejorable', fuente: 'estatico', herramienta: 'ast', convencion: true}, {id: 'x', nivel: 'cumple', fuente: 'hacker', convencion: true}],
    enlaces: {siguiente: {tipo: 'ejercicio', id: 'contar-pares', titulo: 'Una función que decide', motivo: 'Sigue.'}, referencias: [{titulo: 'Libro', unidad: 'sección', pagina: 3}],
      leccion: {id: '../../etc', titulo: 'Funciones'}}});
  assert.deepEqual(review.criterios.map(item => [item.fuente, item.convencion]), [['estatico', true], ['ia', false]]);
  assert.deepEqual(review.enlaces.siguiente, {tipo: 'ejercicio', id: 'contar-pares', titulo: 'Una función que decide', motivo: 'Sigue.'});
  assert.equal(review.enlaces.leccion.id, '');
  assert.equal(review.enlaces.referencias[0].unidad, 'sección');
  assert.equal(core.review({enlaces: {siguiente: {tipo: 'descargar', titulo: 'x'}}}).enlaces.siguiente, null);
});

test('la terminal recorta las salidas enormes y el estado explica el motivo del error', () => {
  const output = Array.from({length: 8193}, (_, i) => String(i)).join('\n');
  const clipped = catalog.clipOutput(output);
  assert.equal(clipped.split('\n').length, 51);
  assert.match(clipped, /… 8143 líneas omitidas …/);
  assert.ok(clipped.endsWith('8192'));
  assert.equal(catalog.clipOutput('a\nb'), 'a\nb');
  assert.ok(catalog.runTranscript({output, notes: []}).length < 400);
  assert.equal(catalog.errorHeadline({error: 'Límite de salida alcanzado (16 KB). Si un ciclo imprime sin parar, revisa que su condición llegue a ser falsa.'}), 'Límite de salida alcanzado (16 KB).');
  assert.equal(catalog.errorHeadline({error: 'Traceback (most recent call last):\n  File "<exec>", line 1\nZeroDivisionError: division by zero\n'}), 'ZeroDivisionError: division by zero');
  assert.equal(catalog.errorHeadline({}), '');
});
