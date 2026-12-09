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
const dir = mkdtempSync(path.join(os.tmpdir(), 'roadcode-python-'));
test.after(() => rmSync(dir, {recursive: true, force: true}));

let counter = 0;
function run(code, input = '') {
  const file = path.join(dir, 'programa' + (counter++) + '.py');
  writeFileSync(file, code, 'utf8');
  const result = spawnSync(PYTHON, ['-I', '-X', 'utf8', file], {input, encoding: 'utf8', timeout: 10000, env: process.env});
  return {out: result.stdout.replace(/\r\n/g, '\n'), error: result.stderr, status: result.status};
}
const pythonExercises = problems.filter(p => p.language === 'Python');

test('cada solución de referencia de Python supera todos sus casos', {skip}, () => {
  let cases = 0;
  for (const p of pythonExercises) {
    for (const [input, expected] of p.cases) {
      const {out, error} = run(p.solution, input);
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
  for (const topic of curriculum.topics.filter(t => !t.language && t.id !== 'entorno')) {
    if (NEW.includes(topic.id)) assert.equal(run(topic.code).out.trimEnd(), topic.output, topic.id + ' (ejemplo)');
    const prediction = run(topic.practiceCode);
    if (NEW.includes(topic.id) || prediction.status === 0) assert.equal(prediction.out.trimEnd(), topic.expected, topic.id + ' (predicción)');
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

test('las lecciones nuevas se añaden al final de su unidad sin reordenar ni presentar unidades incompletas como terminadas', () => {
  const python = academy.units.filter(unit => unit.language === 'Python');
  assert.deepEqual(python[1].topics.slice(0, 3), ['variables', 'operadores', 'condicionales']);
  assert.deepEqual(python[1].topics.slice(3), ['ciclo-while', 'ciclo-for', 'funciones']);
  assert.deepEqual(python[2].topics, ['listas']);
  assert.ok(python[2].pending.length > 0, 'los Ríos siguen en preparación');
  assert.ok(python[0].pending.length > 0, 'el Valle aún no cubre terminal y Git');
  const ids = curriculum.topics.map(t => t.id);
  assert.equal(new Set(ids).size, ids.length, 'identificadores únicos');
  assert.deepEqual(ids.slice(0, 4), ['variables', 'operadores', 'condicionales', 'entorno']);
});
