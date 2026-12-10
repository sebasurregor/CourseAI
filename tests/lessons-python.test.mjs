/* Lecciones y talleres de Python ejecutados con el intérprete del sistema (aislado con -I):
   cada solución de referencia supera todos sus casos, el código inicial no los supera todos,
   las visualizaciones paso a paso coinciden con la ejecución real (tools/python-trace.py) y las
   salidas de los ejemplos y de las predicciones son las que la lección afirma. Si no hay Python
   instalado, estas pruebas se omiten con un aviso; las demás comprobaciones siguen activas. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const curriculum = require('../assets/js/curriculum.js');
const problems = require('../assets/js/problems.js');
const academy = require('../assets/js/academy.js');
const lessonDepth = require('../assets/js/lesson-depth.js');
const lessonTraces = require('../assets/js/lesson-traces.js');
const catalog = require('../assets/js/practice-catalog.js');

const PYTHON = ['python', 'python3'].find(command => spawnSync(command, ['--version'], {encoding: 'utf8'}).status === 0);
const skip = PYTHON ? false : 'No hay intérprete de Python en este equipo.';
const NEW = ['ciclo-while', 'ciclo-for', 'funciones', 'listas'];
const PHASE_05C1 = ['terminal-rutas','git-historial','cadenas','tuplas','diccionarios','conjuntos','pilas-colas','busqueda','ordenamiento'];
const dir = mkdtempSync(path.join(os.tmpdir(), 'roadcode-python-'));
test.after(() => rmSync(dir, {recursive: true, force: true}));

let counter = 0;
function run(code, input = '') {
  const file = path.join(dir, 'programa' + (counter++) + '.py');
  writeFileSync(file, code, 'utf8');
  // Igual que en el Laboratorio, una entrada vacía representa una línea vacía.
  const result = spawnSync(PYTHON, ['-I', '-X', 'utf8', file], {input:input + '\n', encoding: 'utf8', timeout: 10000, env: process.env});
  return {out: result.stdout.replace(/\r\n/g, '\n'), error: result.stderr, status: result.status};
}
// Los ejercicios que escriben archivos se comprueban en el Worker real con python_05c2a_browser.py.
const virtualFiles = new Set(['archivos-texto', 'json-csv']);
const pythonExercises = problems.filter(p => p.language === 'Python' && !virtualFiles.has(p.topic) && p.id !== 'carga-atomica' && !p.consoleDriver);

test('cada solución de referencia de Python supera todos sus casos', {skip}, () => {
  let cases = 0;
  for (const p of pythonExercises) {
    for (const [input, expected] of p.cases) {
      const {out, error, status} = run(p.solution, input);
      assert.equal(status, 0, p.id + (error ? '\n' + error : ''));
      assert.equal(out.trimEnd(), expected, p.id + ' con la entrada ' + JSON.stringify(input) + (error ? '\n' + error : ''));
      cases++;
    }
  }
  assert.ok(cases >= 85, 'se comprobaron ' + cases + ' casos');
});

test('el código inicial nunca supera todos los casos (el reto exige trabajo)', {skip}, () => {
  for (const p of pythonExercises) {
    const passed = p.cases.filter(([input, expected]) => run(catalog.starterFor(p, 'python'), input).out.trimEnd() === expected);
    assert.ok(passed.length < p.cases.length, p.id + ': el código inicial ya resuelve el ejercicio');
  }
});

test('la ejecución paso a paso coincide con la ejecución real del ejemplo', {skip}, () => {
  for (const [id, trace] of Object.entries(lessonTraces)) {
    const topic = curriculum.topics.find(t => t.id === id);
    assert.equal(topic.code, trace.code, id + ': el ejemplo y la visualización deben ser el mismo código');
    const result = spawnSync(PYTHON, ['-I', '-X', 'utf8', 'tools/python-trace.py'], {input: JSON.stringify({code: trace.code}), encoding: 'utf8', env: process.env});
    assert.equal(result.status, 0, result.stderr);
    const real = JSON.parse(result.stdout).steps.map(step => {
      const shown = {line: step.line, vars: step.vars};
      if (Object.keys(step.lists).length) shown.lists = step.lists;
      shown.out = step.out;
      if (step.stack.length > 1) shown.stack = step.stack;
      if (step.returns !== undefined) shown.returns = step.returns;
      return shown;
    });
    const authored = trace.steps.map(({note, ...step}) => {
      assert.ok(typeof note === 'string' && note.length > 8 && note.length <= 120, id + ': cada paso necesita una nota breve');
      return step;
    });
    assert.deepEqual(authored, real, id);
    assert.equal(trace.steps.at(-1).out.trimEnd(), topic.output, id + ': la salida de la lección');
  }
});

test('las salidas de los ejemplos y de las predicciones de Python son correctas', {skip}, () => {
  for (const topic of curriculum.topics.filter(t => !t.language && !virtualFiles.has(t.id))) {
    const example = run(topic.code);
    assert.equal(example.status, 0, example.error);
    assert.equal(example.out.trimEnd(), topic.output, topic.id + ' (ejemplo)');
    const prediction = run(topic.practiceCode);
    assert.equal(prediction.status, 0, prediction.error);
    assert.equal(prediction.out.trimEnd(), topic.expected, topic.id + ' (predicción)');
  }
});

test('ciclos, funciones y listas forman lecciones completas y conectadas', () => {
  for (const id of NEW) {
    const topic = curriculum.topics.find(t => t.id === id);
    assert.ok(topic, id);
    const challenge = problems.find(p => p.id === topic.challenge);
    assert.equal(challenge?.topic, id, id + ': el reto pertenece al tema');
    assert.ok(problems.filter(p => p.topic === id).length >= 4, id + ': al menos cuatro talleres propios');
    assert.deepEqual([...new Set(problems.filter(p => p.topic === id).map(p => p.level))].sort(), ['Avanzado', 'Inicial', 'Intermedio'], id + ': niveles progresivos');
    assert.ok(Number.isInteger(topic.answer) && topic.answer >= 0 && topic.answer < topic.options.length, id + ': respuesta válida');
    assert.ok(lessonTraces[id], id + ': visualización paso a paso');
    assert.ok(lessonDepth[id].sources.length >= 3 && lessonDepth[id].sources.every(source => source.id && source.edition), id + ': citas con edición e identificador');
    assert.ok(catalog.external.some(p => p.topic === id), id + ': práctica de LeetCode relacionada');
    for (const p of problems.filter(item => item.topic === id)) assert.ok(p.hints.length >= 2 && p.reasoning && p.constraints, p.id + ': pistas, explicación y restricciones');
  }
});

test('Valle y Ríos completan las nueve lecciones enumeradas con práctica guiada y un reto independiente', () => {
  const python = academy.units.filter(unit => unit.language === 'Python');
  assert.deepEqual(python[0].topics, ['entorno', ...PHASE_05C1.slice(0,2)]);
  assert.deepEqual(python[1].topics, ['variables', 'operadores', 'condicionales', 'ciclo-while', 'ciclo-for', 'funciones']);
  assert.deepEqual(python[2].topics, ['listas', ...PHASE_05C1.slice(2)]);
  assert.deepEqual(python.filter(unit=>!unit.topics.length).map(unit=>unit.phase), []);
  assert.ok(!python[0].pending && !python[2].pending);
  const ids = curriculum.topics.map(t => t.id);
  assert.equal(new Set(ids).size, ids.length, 'identificadores únicos');
  assert.deepEqual(ids.slice(0, 4), ['variables', 'operadores', 'condicionales', 'entorno']);
  for (const id of PHASE_05C1) {
    const topic = curriculum.topics.find(item=>item.id===id);
    const [guided, challenge] = problems.filter(p=>p.topic===id);
    assert.equal(guided.level, 'Inicial', id);
    assert.equal(challenge.id, topic.challenge, id);
    assert.ok(topic.requires && topic.docs && topic.takeaway, id);
    assert.ok(lessonDepth[id].sources.every(source=>source.id && source.edition), id);
  }
  assert.ok(catalog.matchesTopic(catalog.exercises.get('lc-041'), 'conjuntos'));
  assert.ok(catalog.matchesTopic(catalog.exercises.get('lc-041'), 'variables'));
  assert.ok(!catalog.matchesTopic(catalog.exercises.get('lc-041'), 'ordenamiento'));
});

test('Cima separa el trabajo de los seis hitos de la aceptación del gestor completo', () => {
  const summit = academy.units.find(unit => unit.phase === 7);
  assert.equal(summit.topics.length, 6);
  const topics = summit.topics.map(id => curriculum.topics.find(t => t.id === id));
  assert.equal(new Set(topics.map(t => t.challenge)).size, 6);
  assert.ok(topics.every(t => t.challenge !== 'gestor-cima' && lessonDepth[t.id].sources.length === 2));
  const final = catalog.exercises.get('gestor-cima');
  assert.equal(catalog.consoleProgram(final, 'borrador', false), 'borrador');
  assert.match(catalog.consoleProgram(final, 'borrador'), /run_path/);
  assert.ok(final.cases.some(([input]) => input.includes('@reiniciar')));
  assert.ok(final.cases.some(([input]) => input.includes('@inspeccionar')));
});

test('Ciudad conserva seis hitos ordenados y cada uno tiene su propio reto', () => {
  const city = academy.units.find(unit => unit.phase === 4);
  assert.equal(city.topics.length, 6);
  for (const id of city.topics) {
    const topic = curriculum.topics.find(t => t.id === id);
    const pair = problems.filter(p => p.topic === id);
    assert.deepEqual(pair.map(p => p.level), ['Inicial', 'Intermedio']);
    assert.equal(topic.challenge, pair[1].id);
  }
});

test('Cañón conecta cada estación con dos talleres, fuentes y un reto independiente', () => {
  const {topics} = academy.units.find(unit => unit.phase === 3);
  assert.deepEqual(topics, ['modulos-programa', 'archivos-texto', 'json-csv', 'excepciones-depuracion', 'pruebas-limites']);
  for (const id of topics) {
    const lesson = curriculum.topics.find(item => item.id === id);
    const pair = problems.filter(item => item.topic === id);
    assert.deepEqual(pair.map(item => item.level), ['Inicial', 'Intermedio']);
    assert.equal(pair[1].id, lesson.challenge);
    assert.ok(pair.every(item => item.cases.length >= 3 && item.hints.length >= 2));
    assert.ok(lessonDepth[id].sources.every(source => source.id && source.page));
  }
});
