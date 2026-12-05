'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const storage = require('../assets/js/storage.js');
const { createWizard } = require('../assets/js/profile.js');

function setup(initial) {
  const disk = {
    raw: initial === undefined ? null : JSON.stringify(initial),
    full: false,
    getItem() { return this.raw; },
    setItem(key, raw) {
      assert.equal(key, storage.constants.STORAGE_KEY);
      if (this.full) throw new Error('Cuota sintética');
      this.raw = raw;
    },
    removeItem() { this.raw = null; }
  };
  function openSession() {
    const persistence = storage.createStorage(disk);
    const session = { state: persistence.loadState().state, persistence };
    session.wizard = createWizard(() => session.state, () => persistence.saveState(session.state).ok);
    return session;
  }
  return { disk, openSession, ...openSession() };
}

test('la bienvenida y el perfil inicial no escriben preferencias', () => {
  const { wizard, disk } = setup();
  assert.equal(wizard.screen, 0);
  assert.deepEqual(wizard.profile, storage.createDefaultState().profile);
  assert.equal(disk.raw, null);
});

test('acepta cada nivel canónico y conserva el borrador previo ante un valor inválido', () => {
  const { wizard, disk } = setup();
  wizard.open();
  for (const level of storage.constants.DECLARED_LEVELS.filter(Boolean)) {
    assert.equal(wizard.change('level', level), true);
    assert.equal(wizard.profile.declaredLevel, level);
    assert.equal(wizard.profile.status, 'in_progress');
    assert.equal(new Date(wizard.profile.updatedAt).toISOString(), wizard.profile.updatedAt);
  }
  const raw = disk.raw;
  assert.throws(() => wizard.change('level', 'inventado'));
  assert.equal(disk.raw, raw);
  assert.equal(wizard.profile.declaredLevel, 'intermediate');
});

test('un borrador persiste y se reanuda sin añadir campos al esquema', () => {
  const { wizard, openSession } = setup();
  wizard.open();
  wizard.change('level', 'basic');
  wizard.change('language', 'rust', true);
  wizard.close();
  const resumed = openSession().wizard;
  assert.deepEqual(resumed.profile, wizard.profile);
  resumed.open();
  assert.equal(resumed.screen, 3);
  assert.deepEqual(Object.keys(resumed.profile), Object.keys(storage.createDefaultState().profile));
});

test('omitir, recargar e iniciar más adelante conserva las respuestas previas', () => {
  const { wizard, openSession } = setup();
  wizard.skip();
  assert.equal(openSession().wizard.profile.status, 'skipped');
  wizard.open();
  wizard.change('level', 'basic');
  wizard.skip();
  const resumed = openSession().wizard;
  resumed.open();
  assert.equal(resumed.profile.status, 'in_progress');
  assert.equal(resumed.profile.declaredLevel, 'basic');
});

test('las prioridades son opcionales, pertenecen a la selección y tienen límite de dos', () => {
  const { wizard } = setup();
  for (const id of ['python', 'javascript', 'go']) wizard.change('language', id, true);
  assert.deepEqual(wizard.profile.priorityLanguages, []);
  assert.throws(() => wizard.change('priority', 'rust', true));
  wizard.change('priority', 'python', true);
  wizard.change('priority', 'go', true);
  assert.throws(() => wizard.change('priority', 'javascript', true));
  wizard.change('language', 'python', false);
  assert.deepEqual(wizard.profile.priorityLanguages, ['go']);
});

test('la experiencia se conserva por lenguaje sin inferir un nivel', () => {
  const { wizard } = setup();
  wizard.change('language', 'python', true);
  wizard.change('language', 'go', true);
  for (const experience of ['intro', 'basic', 'intermediate', 'not_sure']) {
    wizard.setExperience('python', experience);
    assert.deepEqual(wizard.profile.languages, [
      { id: 'python', experience }, { id: 'go', experience: 'not_sure' }
    ]);
  }
  assert.throws(() => wizard.setExperience('rust', 'intro'));
});

test('los objetivos se pueden dejar sin definir y nunca se guarda un tercero', () => {
  const { wizard, disk } = setup();
  const [first, second, third] = storage.constants.GOALS;
  wizard.change('goal', first, true);
  wizard.change('goal', second, true);
  assert.throws(() => wizard.change('goal', third, true));
  assert.deepEqual(JSON.parse(disk.raw).profile.goals, [first, second]);
  assert.equal(wizard.profile.goalsStatus, 'defined');
  wizard.change('goal', second, false);
  wizard.change('goal', first, false);
  assert.equal(wizard.profile.goalsStatus, 'undecided');
});

test('disponibilidad y duración son independientes y se pueden volver a dejar sin definir', () => {
  const { wizard } = setup();
  for (const hours of storage.constants.WEEKLY_AVAILABILITIES.filter(Boolean)) {
    wizard.change('hours', hours);
    assert.equal(wizard.profile.weeklyAvailability, hours);
    assert.equal(wizard.profile.availabilityStatus, 'defined');
  }
  for (const minutes of [30, 45, 60, 75]) {
    wizard.change('minutes', String(minutes));
    assert.equal(wizard.profile.sessionMinutes, minutes);
  }
  wizard.change('hours', '');
  assert.equal(wizard.profile.weeklyAvailability, null);
  assert.equal(wizard.profile.availabilityStatus, 'undecided');
  assert.equal(wizard.profile.sessionMinutes, 75);
  wizard.change('minutes', '');
  assert.equal(wizard.profile.sessionMinutes, null);
});

test('retroceder, revisar y consultar no escribe ni pierde respuestas', () => {
  const { wizard, disk } = setup();
  wizard.open();
  wizard.change('goal', 'fundamentos', true);
  wizard.change('hours', '5-7h');
  const before = disk.raw;
  for (const step of [5, 1, 2, 3, 4, 3, 5]) {
    wizard.go(step);
    assert.equal(wizard.screen, step);
  }
  assert.deepEqual(wizard.profile, JSON.parse(before).profile);
  assert.equal(disk.raw, before);
});

test('solo finaliza desde la revisión y con nivel declarado', () => {
  const { wizard } = setup();
  wizard.open();
  wizard.go(5);
  assert.throws(() => wizard.finish(), /nivel/);
  assert.equal(wizard.profile.status, 'in_progress');
  wizard.go(1);
  wizard.change('level', 'basic');
  assert.throws(() => wizard.finish());
  wizard.go(5);
  assert.equal(wizard.finish(), true);
  assert.equal(wizard.profile.status, 'completed');
});

test('consultar un perfil completado conserva su estado y editar requiere confirmar la revisión de nuevo', () => {
  const { wizard, openSession } = setup();
  wizard.change('level', 'basic');
  wizard.go(5);
  wizard.finish();
  const resumed = openSession().wizard;
  resumed.open();
  assert.equal(resumed.screen, 5);
  resumed.go(1);
  assert.equal(resumed.profile.status, 'completed');
  resumed.change('level', 'solid_basic');
  assert.equal(resumed.profile.status, 'in_progress');
  resumed.go(5);
  resumed.finish();
  assert.equal(openSession().wizard.profile.declaredLevel, 'solid_basic');
});

test('editar, omitir y finalizar respeta los cinco campos históricos y la evaluación independiente', () => {
  const original = storage.createDefaultState();
  Object.assign(original, { checks: { e25: true }, quizPassed: { 7: true }, quizScores: { 7: 2 },
    diagnosis: { 11: 'medio' }, notes: 'Línea 1\n🧪' });
  original.competencyAssessment.answers.futura = { selectedOptionId: 'a', answeredAt: null, isDontKnow: false };
  const { wizard, disk } = setup(original);
  wizard.skip();
  wizard.open();
  wizard.change('level', 'scratch');
  wizard.go(5);
  wizard.finish();
  const after = JSON.parse(disk.raw);
  for (const field of Object.keys(original).filter(key => key !== 'profile')) {
    assert.deepEqual(after[field], original[field], field);
  }
});

test('el asistente ve el estado reemplazado por importación y por reinicio', async () => {
  const session = setup().openSession();
  const { persistence } = session;
  const imported = storage.createDefaultState();
  Object.assign(imported.profile, { status: 'completed', declaredLevel: 'intermediate' });
  session.state = (await persistence.importState(JSON.stringify(imported), () => true)).state;
  session.wizard.close();
  session.wizard.open();
  assert.deepEqual(session.wizard.profile, imported.profile);
  session.state = (await persistence.resetState(() => true)).state;
  session.wizard.close();
  assert.equal(session.wizard.screen, 0);
  assert.deepEqual(session.wizard.profile, storage.createDefaultState().profile);
});

test('un fallo al guardar mantiene el perfil en memoria, devuelve fallo y permite exportarlo', () => {
  const { state, wizard, disk } = setup();
  wizard.open();
  const original = disk.raw;
  disk.full = true;
  assert.equal(wizard.change('level', 'intermediate'), false);
  wizard.go(5);
  assert.equal(wizard.finish(), false);
  assert.equal(disk.raw, original);
  assert.deepEqual(JSON.parse(storage.exportState(state)).profile, wizard.profile);
  assert.equal(wizard.profile.status, 'completed');
});
