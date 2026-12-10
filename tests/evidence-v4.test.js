const {test} = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../assets/js/practice-catalog');
const {createStorage, createDefaultState, migrateState, exportState, summarizeState, validateImportPayload} = require('../assets/js/storage');

function memory(raw = null) {
  const backend = {raw, writes: 0, getItem: () => backend.raw, setItem: (_, value) => { backend.raw = value; backend.writes++; }, removeItem: () => { backend.raw = null; }};
  return backend;
}

function withEvidence() {
  const state = createDefaultState();
  const p = catalog.original[0];
  state.evidence.verified[p.id] = {language: 'python', code: p.solution, verifiedAt: '2026-12-07T10:00:00.000Z'};
  state.evidence.readings.variables = '2026-12-07T10:05:00.000Z';
  state.evidence.courses['https://www.skillshare.com/es/classes/python'] = '2026-12-06T09:00:00Z';
  return state;
}

test('un avance v3 se migra a v4 con evidencias vacías y sin escribir al leer', () => {
  const old = createDefaultState();
  delete old.evidence;
  old.schemaVersion = 3;
  old.notes = 'Mis notas · ü';
  const backend = memory(JSON.stringify(old));
  const result = createStorage(backend).loadState();
  assert.equal(result.ok, true);
  assert.equal(backend.writes, 0);
  assert.equal(result.state.schemaVersion, 4);
  assert.deepEqual(result.state.evidence, {verified: {}, readings: {}, courses: {}});
  assert.equal(result.state.notes, 'Mis notas · ü');
});

test('exportar e importar conserva ejercicios verificados, lecturas y cursos en almacenamiento aislado', async () => {
  const state = withEvidence();
  const exported = exportState(state);
  const backend = memory(JSON.stringify(createDefaultState()));
  const storage = createStorage(backend);
  storage.loadState();
  const result = await storage.importState(exported, async () => true);
  assert.equal(result.ok, true);
  assert.deepEqual(result.state.evidence, state.evidence);
  assert.deepEqual(JSON.parse(backend.raw).evidence, state.evidence);
  const reloaded = createStorage(backend).loadState();
  assert.deepEqual(reloaded.state, migrateState(state));
});

test('rechaza evidencias manipuladas en un respaldo', () => {
  const p = catalog.original[0];
  const external = catalog.external[0];
  const cases = [
    s => { s.evidence.verified.inexistente = {language: 'python', code: 'print(1)', verifiedAt: '2026-12-07'}; },
    s => { s.evidence.verified[external.id] = {language: 'python', code: 'x = 1', verifiedAt: '2026-12-07'}; },
    s => { s.evidence.verified['go-proyecto-reto'] = {language: 'go', code: 'package main', verifiedAt: '2026-12-07T10:00:00.000Z'}; },
    s => { s.evidence.verified[p.id].language = 'rust'; },
    s => { s.evidence.verified[p.id].code = catalog.starterFor(p, 'python'); },
    s => { s.evidence.verified[p.id].code = '   '; },
    s => { s.evidence.verified[p.id].verifiedAt = null; },
    s => { s.evidence.verified[p.id].extra = true; },
    s => { s.evidence.readings.inventada = '2026-12-07'; },
    s => { s.evidence.readings.variables = 'ayer'; },
    s => { s.evidence.courses['javascript:alert(1)'] = '2026-12-07'; },
    s => { s.evidence.courses['http://inseguro.example/curso'] = '2026-12-07'; },
    s => { s.evidence.otra = {}; },
    s => { delete s.evidence.courses; }
  ];
  for (const [i, change] of cases.entries()) {
    const state = withEvidence();
    change(state);
    assert.throws(() => validateImportPayload(state), Error, 'caso ' + i);
  }
  const state = withEvidence();
  state.evidence.readings = JSON.parse('{"__proto__":{"x":1}}');
  assert.throws(() => validateImportPayload(state));
});

test('el resumen permite comparar dos copias del avance', () => {
  const summary = summarizeState(withEvidence());
  assert.equal(summary.verified, 1);
  assert.equal(summary.readings, 1);
  assert.equal(summary.courses, 1);
  assert.equal(summary.lastActivity, '2026-12-07T10:05:00.000Z');
  assert.equal(summarizeState(createDefaultState()).lastActivity, null);
});
