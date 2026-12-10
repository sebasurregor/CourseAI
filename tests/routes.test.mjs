/* Rutas de JavaScript y SQL: cada salida esperada se comprueba ejecutando el código de verdad.
   JavaScript corre en un proceso de Node con prompt() simulado; SQL, en el mismo ejecutor que usa
   el servidor (server/sql-runner.mjs), con SQLite en memoria. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import os from 'node:os';
import path from 'node:path';
import {runSql} from '../server/sql-runner.mjs';

const require = createRequire(import.meta.url);
const curriculum = require('../assets/js/curriculum.js');
const problems = require('../assets/js/problems.js');
const catalog = require('../assets/js/practice-catalog.js');
const academy = require('../assets/js/academy.js');
const heritage = require('../assets/js/heritage.js');
const lessonDepth = require('../assets/js/lesson-depth.js');

const dir = mkdtempSync(path.join(os.tmpdir(), 'roadcode-routes-'));
test.after(() => rmSync(dir, {recursive: true, force: true}));
const PRELUDE = "const __lines = require('node:fs').readFileSync(0, 'utf8').split(/\\r?\\n/);\nglobalThis.prompt = () => (__lines.length ? __lines.shift() : null);\n";
let counter = 0;
function runJs(code, input = '') {
  const file = path.join(dir, 'programa-' + (++counter) + '.cjs');
  writeFileSync(file, PRELUDE + code + '\n');
  const result = spawnSync(process.execPath, [file], {input, encoding: 'utf8', timeout: 5000});
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}
const ids = language => academy.units.filter(unit => unit.language === language).flatMap(unit => unit.topics);
const topicsOf = language => ids(language).map(id => curriculum.topics.find(topic => topic.id === id));

test('cada ruta ejecutable tiene lecciones completas con su lenguaje, lectura y documentación', () => {
  for (const [language, code] of [['JavaScript', 'javascript'], ['SQL', 'sql']]) {
    const topics = topicsOf(language);
    assert.equal(topics.length, language === 'JavaScript' ? 24 : 18, language);
    for (const topic of topics) {
      assert.ok(topic, language);
      assert.equal(topic.language, language, topic.id);
      if (topic.book) assert.ok(heritage.books.some(book => book[0].startsWith(topic.book)), topic.id + ': libro del catálogo');
      assert.match(topic.docs.url, /^https:\/\//, topic.id);
      assert.ok(topic.requires && topic.takeaway && topic.why && topic.practiceWhy, topic.id);
      assert.ok(topic.options[topic.answer], topic.id);
      assert.ok(Object.hasOwn(lessonDepth, topic.id), topic.id + ': profundiza con tus libros');
      const group = problems.filter(p => p.topic === topic.id);
      assert.equal(group.length, topic.book ? 4 : 2, topic.id);
      assert.ok(group.some(p => p.id === topic.challenge), topic.id + ': reto');
      for (const p of group) {
        assert.equal(p.language, language, p.id);
        assert.deepEqual(catalog.languagesFor(p), [code], p.id);
        assert.ok(p.cases.length >= 3 && p.hints.length >= 2 && p.reasoning, p.id);
        assert.equal(new Set(p.cases.map(catalog.caseId)).size, p.cases.length, p.id + ': casos distintos');
        assert.notEqual(p.solution.trim(), catalog.starterFor(p, code).trim(), p.id);
      }
    }
  }
});

test('las soluciones de JavaScript superan todos sus casos y el código inicial no', () => {
  for (const p of problems.filter(item => item.language === 'JavaScript')) {
    for (const [input, expected] of p.cases) {
      assert.ok(catalog.matchesOutput(p, expected, runJs(p.solution, input).trimEnd()), p.id + ' con ' + JSON.stringify(input));
    }
    assert.ok(p.cases.some(([input, expected]) => !catalog.matchesOutput(p, expected, runJs(p.starter, input).trimEnd())), p.id + ': el inicio no resuelve el reto');
  }
});

test('los ejemplos y las predicciones de JavaScript muestran la salida anunciada', () => {
  for (const topic of topicsOf('JavaScript')) {
    assert.equal(runJs(topic.code).trimEnd(), topic.output, topic.id + ': ejemplo');
    assert.equal(runJs(topic.practiceCode).trimEnd(), topic.expected, topic.id + ': predicción');
  }
});

test('las soluciones de SQL superan todos sus casos y el código inicial no', async () => {
  for (const p of problems.filter(item => item.language === 'SQL')) {
    for (const [setup, expected] of p.cases) {
      const result = await runSql({setup, query: p.solution});
      assert.equal(result.error, undefined, p.id + ': ' + result.error);
      assert.ok(catalog.matchesOutput(p, expected, result.output.trimEnd()), p.id + '\n' + result.output + '\n≠\n' + expected);
    }
    const result = await runSql({setup: p.cases[0][0], query: p.starter});
    assert.ok(result.error, p.id + ': una consulta vacía no supera el caso');
  }
});

test('los ejemplos y las predicciones de SQL muestran el resultado anunciado', async () => {
  for (const topic of topicsOf('SQL')) {
    const example = await runSql({query: topic.code});
    assert.equal(example.error, undefined, topic.id + ': ' + example.error);
    assert.equal(example.output.trimEnd(), topic.output, topic.id + ': ejemplo');
    const practice = await runSql({query: topic.practiceCode});
    assert.equal(practice.output.trimEnd(), topic.expected, topic.id + ': predicción');
  }
});

test('las rutas nuevas no cambian el orden ni los identificadores de las lecciones de Python', () => {
  assert.deepEqual(curriculum.topics.slice(0, 4).map(topic => topic.id), ['variables', 'operadores', 'condicionales', 'entorno']);
  // Las lecciones nuevas de Python (05A) se añaden detrás: el orden de las existentes se conserva.
  const originalPython = ['entorno', 'variables', 'operadores', 'condicionales', 'ciclo-while', 'ciclo-for', 'funciones', 'listas'];
  assert.deepEqual(academy.route().map(topic=>topic.id).filter(id=>originalPython.includes(id)), originalPython);
  assert.ok(problems.filter(p => p.language === 'Python').every(p => catalog.languagesFor(p)[0] === 'python'));
});

test('las prácticas compiladas tienen literales reproducibles y evidencia manual', () => {
  for (const language of ['Go','Rust']) {
    for (const topic of topicsOf(language)) {
      const group = problems.filter(p => p.topic === topic.id);
      assert.equal(group.length, 2);
      for (const p of group) {
        assert.ok(p.command && p.cases.length >= 3);
        assert.deepEqual(catalog.languagesFor(p), [language.toLowerCase()]);
        assert.ok(!p.consoleDriver);
      }
    }
  }
});

test('SQLite aplica la política de configuración tanto al preparar los datos como al consultar', async () => {
  const readSetting = 'PRAGMA foreign_keys;';
  const fixtures = await runSql({setup:readSetting, query:'SELECT 1;'});
  assert.equal(fixtures.phase, 'carga');
  assert.match(fixtures.error, /no está permitida/);
  const query = await runSql({query:readSetting});
  assert.equal(query.phase, 'ejecución');
  assert.match(query.error, /no está permitida/);
});
