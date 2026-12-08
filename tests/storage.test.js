'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createDefaultState, validateImportPayload, migrateState, exportState, createStorage } =
  require('../assets/js/storage.js');

const { constants } = require('../assets/js/storage.js');
const { phases, weeks, exercises, diagnostics, downloadProgress } = require('../assets/js/app.js');
const KEY = constants.STORAGE_KEY;
const approve = () => true;

function legacy() {
  return {
    checks: { p0_t4: false, p7_t7: true, p0_project: true, p7_c3: false, w11: true, e25: true },
    quizPassed: { 0: false, 7: true }, quizScores: { 0: 0, 7: 2 },
    diagnosis: { 0: '', 1: 'medio', 2: 'no', 11: 'si' }, notes: 'Línea ñ 🧠\n变量\n'
  };
}

function populated() {
  const state = migrateState(legacy());
  state.profile = {
    ...state.profile, status: 'completed', updatedAt: '2024-02-29T16:15:01-05:00', declaredLevel: 'basic',
    languages: [{ id: 'go', experience: 'not_sure' }, { id: 'rust', experience: 'basic' }],
    priorityLanguages: ['rust', 'go'], goals: ['fundamentos'], goalsStatus: 'defined',
    weeklyAvailability: '2-4h', availabilityStatus: 'defined', sessionMinutes: 45
  };
  state.competencyAssessment = {
    ...state.competencyAssessment, status: 'in_progress', preferredCodeView: 'javascript',
    skippedCompetencies: ['ciclos'], answers: {
      pregunta_desconocida: { selectedOptionId: 'opción futura', isDontKnow: false, answeredAt: '2024-01-01T12:30:00.125Z' },
      otra: { selectedOptionId: null, isDontKnow: true, answeredAt: null }
    }
  };
  return state;
}

// Cada prueba recibe su propia clave simulada. Los fallos ocurren antes de escribir.
function setup(raw = null) {
  const backend = {
    raw, fault: null, writes: 0,
    getItem(key) {
      assert.equal(key, KEY);
      if (this.fault === 'read') throw new DOMException('Denegado', 'SecurityError');
      return this.raw;
    },
    setItem(key, text) {
      assert.equal(key, KEY);
      if (this.fault) throw new DOMException('Escritura denegada', this.fault);
      this.writes++;
      this.raw = text;
    },
    removeItem(key) {
      assert.equal(key, KEY);
      if (this.fault) throw new DOMException('Borrado denegado', 'SecurityError');
      this.raw = null;
    }
  };
  return { backend, session: createStorage(backend) };
}

test('el estado inicial es v4 vacío y cada instancia tiene colecciones propias', () => {
  const first = createDefaultState();
  assert.deepEqual(first, {
    lessons:{}, drafts:{}, externalPractice:{}, diagnosticAnswers:{},
    evidence: { verified: {}, readings: {}, courses: {} },
    schemaVersion: 4, checks: {}, quizPassed: {}, quizScores: {}, diagnosis: {}, notes: '',
    profile: { status: 'not_started', updatedAt: null, declaredLevel: null, languages: [], priorityLanguages: [],
      goals: [], goalsStatus: 'undecided', weeklyAvailability: null, availabilityStatus: 'undecided', sessionMinutes: null },
    competencyAssessment: { bankVersion: 1, status: 'not_started', updatedAt: null, preferredCodeView: 'pseudo',
      answers: {}, skippedCompetencies: [] }
  });
  first.profile.priorityLanguages.push('python');
  assert.deepEqual(createDefaultState().profile.priorityLanguages, []);
});

test('v1 con o sin versión conserva los cinco campos, Unicode, líneas y booleanos falsos', () => {
  const input = legacy();
  for (const source of [input, { ...input, schemaVersion: 1 }]) {
    assert.deepEqual(migrateState(source), { ...createDefaultState(), ...input });
  }
});

test('la migración es idempotente y no comparte objetos con el original', () => {
  for (const input of [legacy(), populated()]) {
    const before = structuredClone(input);
    const migrated = migrateState(input);
    const second = migrateState(migrated);
    assert.deepEqual(migrated, second);
    second.profile.languages.push({ id: 'python', experience: 'intro' });
    migrated.checks.w0 = true;
    migrated.competencyAssessment.answers.otra = {};
    assert.deepEqual(input, before);
    assert.notDeepEqual(second.profile, migrated.profile);
  }
});

test('la carga distingue clave ausente, v1 y v3, sin escribir durante la lectura', () => {
  for (const input of [null, legacy(), populated()]) {
    const { session, backend } = setup(input && JSON.stringify(input));
    const result = session.loadState();
    assert.equal(result.ok, true);
    assert.equal(result.persistenceBlocked, false);
    assert.deepEqual(result.state, input ? migrateState(input) : createDefaultState());
    assert.equal(backend.writes, 0);
    assert.equal(session.saveState(result.state).ok, true);
    assert.deepEqual(JSON.parse(backend.raw), result.state);
  }
});

test('rechaza contenedores, campos faltantes, tipos y claves fuera del contrato', () => {
  for (const input of [null, false, 3, [], 'texto', {}, Object.create({ checks: {} })]) {
    assert.throws(() => migrateState(input));
  }
  const samples = {
    checks: [[], { e0: 1 }, { w12: false }, { e26: true }, { p0_t5: true }, { p7_c4: false }, { nuevo: true }],
    quizPassed: [{ 0: 1 }, { 8: true }], quizScores: [{ 0: 4 }, { 0: -1 }, { 0: NaN }, { 0: Infinity },
      { 0: 1.2 }, { 0: '2' }, { 0: '<b>2</b>' }, { 0: 3 }],
    diagnosis: [{ 12: 'si' }, { 0: 'sí' }], notes: [null, {}, 1],
    profile: [null, []], competencyAssessment: [false, {}]
  };
  for (const [field, values] of Object.entries(samples)) {
    for (const value of values) assert.throws(() => migrateState({ ...populated(), [field]: value }), Error, field);
    const incomplete = populated();
    delete incomplete[field];
    assert.throws(() => migrateState(incomplete));
  }
  assert.throws(() => migrateState({ ...legacy(), assessment: {} }));
});

test('solo se aceptan versiones de esquema conocidas y numéricas', () => {
  for (const version of [0, -1, '2', null, 5, 99, 1.5]) {
    assert.throws(() => migrateState({ ...legacy(), schemaVersion: version }), /versión/);
  }
});

test('rechaza claves peligrosas en todos los objetos y mapas', () => {
  for (const key of ['__proto__', 'constructor', 'prototype']) {
    for (const path of ['', 'checks', 'quizPassed', 'quizScores', 'diagnosis', 'profile', 'profile.languages.0',
      'competencyAssessment', 'competencyAssessment.answers', 'competencyAssessment.answers.otra']) {
      const input = populated();
      const target = path ? path.split('.').reduce((object, name) => object[name], input) : input;
      Object.defineProperty(target, key, { enumerable: true, value: { datoSintetico: true } });
      const raw = JSON.stringify(input);
      assert.throws(() => migrateState(JSON.parse(raw)), Error, path);
    }
  }
  assert.equal(Object.prototype.datoSintetico, undefined);
});

test('solo copia propiedades enumerables propias', () => {
  const input = legacy();
  Object.defineProperty(input.checks, 'privado', { value: 5 });
  assert.deepEqual(migrateState(input).checks, legacy().checks);
});

test('las prioridades son una selección única de hasta dos lenguajes declarados', () => {
  const input = populated();
  input.profile.languages = ['python', 'javascript', 'go', 'rust'].map((id, i) =>
    ({ id, experience: ['intro', 'basic', 'intermediate', 'not_sure'][i] }));
  for (const choices of [[], ['python'], ['python', 'javascript'], ['go', 'rust']]) {
    input.profile.priorityLanguages = choices;
    assert.equal(validateImportPayload(input), true);
  }
  for (const choices of [['ruby'], ['python', 'python'], ['go', 'rust', 'python'], null]) {
    input.profile.priorityLanguages = choices;
    assert.throws(() => migrateState(input));
  }
  input.profile.languages = [{ id: 'go', experience: 'intro' }];
  input.profile.priorityLanguages = ['python'];
  assert.throws(() => migrateState(input));
});

test('perfil valida listas, fechas, estados y su relación con las preferencias', () => {
  const overrides = [
    { status: 'hecho' }, { declaredLevel: false }, { languages: [{ id: 'go', experience: 'fluido' }] },
    { languages: [{ id: 'go', experience: 'basic' }, { id: 'go', experience: 'intro' }] },
    { goals: ['inexistente'] }, { goals: ['fundamentos', 'fundamentos'] }, { goalsStatus: 'undecided' },
    { weeklyAvailability: '24h' }, { availabilityStatus: 'undecided' }, { sessionMinutes: '45-60' },
    { updatedAt: '2025-02-29T10:00:00Z' }, { updatedAt: 'mañana' }
  ];
  for (const override of overrides) {
    const state = populated();
    Object.assign(state.profile, override);
    assert.throws(() => migrateState(state));
  }
});

test('conserva identificadores de pregunta y opción desconocidos y respuestas «No lo sé»', () => {
  const input = populated();
  assert.deepEqual(migrateState(input).competencyAssessment.answers, input.competencyAssessment.answers);
});

test('las respuestas solo admiten los tres campos propios y valores coherentes', () => {
  const answer = populated().competencyAssessment.answers.pregunta_desconocida;
  for (const extra of ['isCorrect', 'tier', 'competencyId', 'cognitiveType']) {
    const state = populated();
    state.competencyAssessment.answers.q = { ...answer, [extra]: true };
    assert.throws(() => migrateState(state));
  }
  for (const bad of [[], {}, { ...answer, answeredAt: 'hoy' }, { ...answer, isDontKnow: true },
    { ...answer, selectedOptionId: null }, { ...answer, isDontKnow: 1 }, { ...answer, selectedOptionId: ' ' }]) {
    const state = populated();
    state.competencyAssessment.answers.q = bad;
    assert.throws(() => migrateState(state));
  }
  for (const override of [{ bankVersion: 2 }, { preferredCodeView: 'ruby' }, { status: 'otro' },
    { skippedCompetencies: ['ciclos', 'ciclos'] }, { skippedCompetencies: ['inventada'] }]) {
    const state = populated();
    Object.assign(state.competencyAssessment, override);
    assert.throws(() => migrateState(state));
  }
});

test('datos corruptos o futuros permanecen intactos tras guardados automáticos', () => {
  for (const raw of ['', '{rot', '[]', 'null', '{"schemaVersion":99}', '{"notes":{}}']) {
    const { session, backend } = setup(raw);
    const result = session.loadState();
    assert.equal(result.ok, false);
    assert.equal(result.reason, raw.includes('99') ? 'version' : 'invalid');
    assert.equal(result.persistenceBlocked, true);
    assert.deepEqual(result.state, createDefaultState());
    result.state.notes = 'Recuperable en memoria';
    assert.equal(session.saveState(result.state).reason, 'blocked');
    assert.equal(JSON.parse(exportState(result.state)).notes, result.state.notes);
    assert.equal(backend.raw, raw);
    assert.equal(backend.writes, 0);
  }
});

test('un fallo de lectura protege el avance aunque vuelva a haber acceso', () => {
  const raw = JSON.stringify(legacy());
  const { session, backend } = setup(raw);
  backend.fault = 'read';
  const result = session.loadState();
  assert.equal(result.reason, 'read');
  backend.fault = null;
  assert.equal(session.saveState(result.state).reason, 'blocked');
  assert.equal(backend.raw, raw);
});

test('fallos ordinarios de cuota y permisos conservan los cambios en memoria y permiten exportar y reintentar', () => {
  for (const fault of ['QuotaExceededError', 'SecurityError']) {
    const { session, backend } = setup();
    const { state } = session.loadState();
    state.notes = 'Sesión en curso';
    backend.fault = fault;
    const result = session.saveState(state);
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'write');
    assert.equal(result.error.name, fault);
    assert.equal(backend.raw, null);
    assert.deepEqual(JSON.parse(exportState(state)), state);
    backend.fault = null;
    assert.equal(session.saveState(state).ok, true);
  }
});

test('si falla la relectura antes del guardado, no se sobrescribe lo que hay en disco', () => {
  const raw = JSON.stringify(legacy());
  const { session, backend } = setup(raw);
  const { state } = session.loadState();
  state.notes = 'Cambio sin guardar';
  backend.fault = 'read';
  assert.equal(session.saveState(state).reason, 'read');
  assert.equal(backend.raw, raw);
  assert.equal(JSON.parse(exportState(state)).notes, state.notes);
  backend.fault = null;
  assert.equal(session.saveState(state).ok, true);
});

test('una edición con tipo inválido devuelve un error sin escribir ni modificar el objeto recibido', () => {
  const raw = JSON.stringify(legacy());
  const { session, backend } = setup(raw);
  const { state } = session.loadState();
  state.notes = {};
  assert.equal(session.saveState(state).reason, 'invalid');
  assert.deepEqual(state.notes, {});
  assert.equal(backend.raw, raw);
  assert.throws(() => exportState(state));
});

test('una importación inválida o sin espacio conserva disco, memoria y bloqueo previo', async () => {
  for (const raw of [JSON.stringify(legacy()), '{corrupto']) {
    const { session, backend } = setup(raw);
    const loaded = session.loadState();
    const before = structuredClone(loaded.state);
    for (const text of ['[]', '{rot', '{"schemaVersion":3}', JSON.stringify({ ...legacy(), notes: {} })]) {
      assert.equal((await session.importState(text, approve)).ok, false);
    }
    backend.fault = 'QuotaExceededError';
    const failed = await session.importState(exportState(populated()), approve);
    assert.equal(failed.reason, 'write');
    assert.equal(failed.state, undefined);
    assert.deepEqual(loaded.state, before);
    assert.equal(backend.raw, raw);
    backend.fault = null;
    assert.equal(session.saveState(loaded.state).ok, loaded.ok);
  }
});

test('ida y vuelta v3 e importación v1 restauran y levantan la protección', async () => {
  for (const input of [legacy(), populated()]) {
    const { session, backend } = setup('{rot');
    session.loadState();
    const result = await session.importState(JSON.stringify(input), approve);
    assert.equal(result.ok, true);
    assert.deepEqual(result.state, migrateState(input));
    assert.deepEqual(JSON.parse(backend.raw), result.state);
    assert.deepEqual((await session.importState(exportState(result.state), approve)).state, result.state);
    assert.equal(session.saveState(result.state).ok, true);
  }
});

test('reinicio completo y posterior guardado desde datos válidos o protegidos', async () => {
  for (const raw of [JSON.stringify(populated()), '{rot']) {
    const { session, backend } = setup(raw);
    session.loadState();
    backend.fault = 'SecurityError';
    assert.equal((await session.resetState(approve)).reason, 'remove');
    assert.equal(backend.raw, raw);
    backend.fault = null;
    const result = await session.resetState(approve);
    assert.equal(backend.raw, null);
    assert.deepEqual(result.state, createDefaultState());
    assert.equal(session.saveState(result.state).ok, true);
  }
});

test('un cambio de la copia persistente en otra pestaña bloquea el guardado obsoleto', async () => {
  const { session, backend } = setup();
  const loaded = session.loadState();
  const other = createStorage(backend);
  await other.importState(JSON.stringify(legacy()), approve);
  const raw = backend.raw;
  assert.equal(session.saveState(loaded.state).reason, 'changed');
  assert.equal(session.saveState(loaded.state).reason, 'blocked');
  assert.equal(backend.raw, raw);
});

const replacementActions = {
  importar: (session, decide) => session.importState(exportState(populated()), decide),
  reiniciar: (session, decide) => session.resetState(decide)
};

for (const [action, replace] of Object.entries(replacementActions)) {
  test(action + ' revisa la copia de otra pestaña y permite cancelar o confirmar', async () => {
    const { session, backend } = setup(JSON.stringify(legacy()));
    const local = session.loadState().state;
    local.notes = 'edición local';
    const other = createStorage(backend);
    const remote = other.loadState().state;
    remote.notes = 'edición externa';
    other.saveState(remote);
    const originalRaw = backend.raw;
    let review;
    const cancelled = await replace(session, info => { review = info; return false; });
    assert.equal(review.changed, true);
    assert.equal(review.hasStored, true);
    assert.equal(cancelled.reason, 'cancelled');
    assert.equal(backend.raw, originalRaw);
    assert.equal(local.notes, 'edición local');
    assert.equal(session.saveState(local).reason, 'changed');

    const restored = await replace(session, approve);
    assert.equal(restored.ok, true);
    assert.deepEqual(restored.state, action === 'importar' ? populated() : createDefaultState());
    assert.equal(session.saveState(restored.state).ok, true);
    assert.deepEqual(JSON.parse(backend.raw), restored.state);
  });

  test(action + ' aborta si la copia cambia durante la confirmación y exige revisar de nuevo', async () => {
    const { session, backend } = setup(JSON.stringify(legacy()));
    const original = session.loadState().state;
    const remote = { ...legacy(), notes: 'cambio mientras se decide' };
    const other = createStorage(backend);
    other.loadState();
    const result = await replace(session, () => {
      other.saveState(migrateState(remote));
      return true;
    });
    assert.equal(result.reason, 'changed');
    assert.deepEqual(JSON.parse(backend.raw), migrateState(remote));
    assert.deepEqual(original, migrateState(legacy()));
    assert.equal(backend.writes, 1);
    const reviewed = await replace(session, info => info.changed);
    assert.equal(reviewed.ok, true);
  });

  test(action + ' distingue copias protegidas e incompatibles y exige consentimiento', async () => {
    for (const [raw, reason] of [['{ilegible', 'invalid'], ['{"schemaVersion":7}', 'version']]) {
      const { session, backend } = setup(raw);
      session.loadState();
      let details;
      assert.equal((await replace(session, info => { details = info; return false; })).reason, 'cancelled');
      assert.deepEqual(details, { changed: false, protected: true, protection: reason, hasStored: true });
      assert.equal((await replace(session, undefined)).reason, 'cancelled');
      assert.equal(backend.raw, raw);
      assert.equal(backend.writes, 0);
    }
  });

  test(action + ' se cancela si cualquiera de las dos lecturas falla', async () => {
    const raw = JSON.stringify(legacy());
    const { session, backend } = setup(raw);
    session.loadState();
    backend.fault = 'read';
    let prompts = 0;
    assert.equal((await replace(session, () => { prompts++; return true; })).reason, 'read');
    assert.equal(prompts, 0);
    backend.fault = null;
    assert.equal((await replace(session, () => { backend.fault = 'read'; return true; })).reason, 'read');
    assert.equal(backend.raw, raw);
    assert.equal(backend.writes, 0);
  });
}

test('solo un respaldo válido llega a la confirmación de importación', async () => {
  const { session, backend } = setup(JSON.stringify(legacy()));
  session.loadState();
  let prompts = 0;
  for (const text of ['{', '{"schemaVersion":999}', JSON.stringify({ ...legacy(), notes: 42 })]) {
    assert.equal((await session.importState(text, () => { prompts++; return true; })).ok, false);
  }
  assert.equal(prompts, 0);
  assert.equal(backend.writes, 0);
});

test('v1 y v3 preservan los intentos históricos y rechazan pares de quiz huérfanos o contradictorios', () => {
  for (const base of [legacy(), createDefaultState()]) {
    for (const score of [0, 1, 2, 3]) {
      const input = { ...base, quizScores: { 0: score }, quizPassed: { 0: score >= 2 } };
      assert.deepEqual(migrateState(input).quizScores, input.quizScores);
      assert.deepEqual(migrateState(input).quizPassed, input.quizPassed);
      for (const invalid of [{ quizPassed: {} }, { quizPassed: { 1: score >= 2 } },
        { quizPassed: { 0: score < 2 } }, { quizScores: {} }]) {
        assert.throws(() => migrateState({ ...input, ...invalid }), /quizPassed/);
      }
    }
    assert.equal(validateImportPayload({ ...base, quizScores: {}, quizPassed: {} }), true);
  }
});

test('los 136 identificadores de progreso corresponden a los catálogos de la aplicación', () => {
  const expected = new Set();
  for (const phase of phases) {
    phase.topics.forEach((_, index) => expected.add(`p${phase.id}_t${index}`));
    phase.criteria.forEach((_, index) => expected.add(`p${phase.id}_c${index}`));
    expected.add(`p${phase.id}_project`);
  }
  weeks.forEach((_, index) => expected.add('w' + index));
  exercises.forEach((_, index) => expected.add('e' + index));
  assert.equal(expected.size, 136);

  const progress = createDefaultState();
  progress.checks = Object.fromEntries(Array.from(expected, key => [key, true]));
  for (const phase of phases) {
    progress.quizScores[phase.id] = 2;
    progress.quizPassed[phase.id] = true;
  }
  diagnostics.forEach((_, index) => { progress.diagnosis[index] = 'medio'; });
  assert.deepEqual(migrateState(progress), progress);

  function reject(key) {
    assert.throws(() => validateImportPayload({ ...progress, checks: { [key]: true } }), /checks/, key);
  }
  for (const phase of phases) {
    reject(`p${phase.id}_t${phase.topics.length}`);
    reject(`p${phase.id}_c${phase.criteria.length}`);
  }
  reject('p' + phases.length + '_project');
  reject('w' + weeks.length);
  reject('e' + exercises.length);
});

test('las constantes públicas y sus listas son de solo lectura', () => {
  assert.equal(constants.STORAGE_KEY, 'miRoadmapProgramacionV1');
  assert.equal(constants.SCHEMA_VERSION, 4);
  assert.deepEqual(constants.SESSION_MINUTES, [null, 30, 45, 60, 75]);
  assert.deepEqual(constants.GOALS, ['fundamentos', 'materias_universitarias', 'ejercicios_sin_tutoriales',
    'proyecto_de_portafolio', 'explorar_especializaciones']);
  assert.throws(() => { require('../assets/js/storage.js').constants = {}; }, TypeError);
  assert.throws(() => { constants.STORAGE_KEY = ''; }, TypeError);
  for (const value of Object.values(constants).filter(Array.isArray)) {
    assert.throws(() => value.push('otro'), TypeError);
    assert.throws(() => { value[0] = 'otro'; }, TypeError);
  }
});

test('solo el perfil completado requiere un nivel declarado', () => {
  const state = createDefaultState();
  for (const status of ['not_started', 'skipped', 'in_progress']) {
    state.profile.status = status;
    assert.equal(validateImportPayload(state), true);
  }
  state.profile.status = 'completed';
  assert.throws(() => migrateState(state), /declaredLevel/);
  for (const level of constants.DECLARED_LEVELS.filter(value => value !== null)) {
    state.profile.declaredLevel = level;
    assert.equal(validateImportPayload(state), true);
  }
});

test('el perfil conserva hasta dos objetivos y las duraciones independientes', () => {
  const state = populated();
  state.profile.goals = constants.GOALS.slice(0, 2);
  for (const minutes of constants.SESSION_MINUTES) {
    state.profile.sessionMinutes = minutes;
    assert.deepEqual(migrateState(state), state);
  }
  state.profile.goals.push(constants.GOALS[2]);
  assert.throws(() => migrateState(state), /goals/);
});

test('importación UTF-8 elimina únicamente un BOM inicial', async () => {
  const { session, backend } = setup();
  session.loadState();
  const input = { ...legacy(), notes: '\uFEFFnota\uFEFF' };
  const json = JSON.stringify(input);
  const restored = await session.importState('\uFEFF' + json, approve);
  assert.deepEqual(restored.state, migrateState(input));
  const raw = backend.raw;
  for (const prefix of ['\uFEFF\uFEFF', ' \uFEFF']) {
    assert.equal((await session.importState(prefix + json, approve)).reason, 'invalid');
    assert.equal(backend.raw, raw);
  }
});

test('un fallo al generar el archivo se comunica sin cambiar memoria ni almacenamiento', () => {
  const raw = JSON.stringify(legacy());
  const { session, backend } = setup(raw);
  const state = session.loadState().state;
  const before = structuredClone(state);
  const notices = [];
  const failing = { exportState() { throw new Error('Fallo sintético de serialización'); } };
  downloadProgress(state, failing, message => notices.push(message));
  assert.equal(notices.length, 1);
  assert.match(notices[0], /No se pudo generar/);
  assert.deepEqual(state, before);
  assert.equal(backend.raw, raw);
  assert.equal(backend.writes, 0);
});
