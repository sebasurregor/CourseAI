const {test} = require('node:test');
const assert = require('node:assert/strict');
const smart = require('../assets/js/smart-diagnostic');
const legacyBank = require('../assets/js/diagnostic-bank');
const accountRules = require('../assets/js/account');
const codeEditor = require('../assets/js/code-editor');
const {createDefaultState, validateImportPayload} = require('../assets/js/storage');

test('el banco tiene 40 preguntas: 4 por competencia en niveles 1, 2, 2 y 3, con respuestas y explicaciones válidas', () => {
  assert.equal(smart.questions.length, 40);
  assert.equal(new Set(smart.questions.map(q => q.id)).size, 40);
  for (const comp of smart.competencies) {
    const levels = smart.questions.filter(q => q.comp === comp.id).map(q => q.level).sort();
    assert.deepEqual(levels, [1, 2, 2, 3], comp.id);
  }
  for (const q of smart.questions) {
    assert.ok(q.options.length >= 3 && q.options.length <= 4, q.id);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, q.id);
    assert.ok(q.why.length > 10, q.id);
    for (const index of Object.keys(q.wrong)) assert.notEqual(Number(index), q.answer, q.id);
  }
});

test('las tres preguntas históricas conservan opciones y respuesta del banco anterior', () => {
  for (const old of legacyBank) {
    const item = smart.byId.get(old.id);
    assert.deepEqual(item.options, old.options);
    assert.equal(item.answer, old.answer);
  }
});

test('la ruta adaptativa sube tras un acierto, baja tras un fallo y desempata si hay discrepancia', () => {
  const state = createDefaultState();
  const first = smart.next(state);
  assert.equal(first.kind, 'self');
  state.diagnosis[first.comp.self] = 'medio';
  const q1 = smart.next(state);
  assert.equal(q1.kind, 'question');
  assert.equal(q1.item.level, 2);
  smart.record(state, q1.item, q1.item.answer);
  const q2 = smart.next(state);
  assert.equal(q2.item.comp, q1.item.comp);
  assert.equal(q2.item.level, 3);
  smart.record(state, q2.item, 'unsure');
  const q3 = smart.next(state);
  assert.equal(q3.item.comp, q1.item.comp);
  assert.equal(q3.item.level, 2);
  assert.notEqual(q3.item.id, q1.item.id);
  smart.record(state, q3.item, (q3.item.answer + 1) % q3.item.options.length);
  assert.notEqual(smart.next(state).comp.id, q1.item.comp);
  assert.doesNotThrow(() => validateImportPayload(state));
  assert.equal(state.competencyAssessment.answers[q2.item.id].isDontKnow, true);
});

test('un diagnóstico completo termina en cierre, clasifica y propone un punto de partida', () => {
  const state = createDefaultState();
  for (let guard = 0; guard < 80; guard++) {
    const step = smart.next(state);
    if (step.kind === 'self') state.diagnosis[step.comp.self] = 'si';
    else if (step.kind === 'question') smart.record(state, step.item, step.comp.id === 'poo' ? 'unsure' : step.item.answer);
    else if (step.kind === 'closing') smart.closingSelf.forEach(i => { state.diagnosis[i] = 'medio'; });
    else break;
  }
  assert.equal(smart.next(state).kind, 'done');
  const result = smart.results(state);
  assert.equal(result.answered, 20);
  assert.equal(result.rows.find(r => r.comp.id === 'poo').status, 'needs_reinforcement');
  assert.equal(result.rows.find(r => r.comp.id === 'ciclos').status, 'mastered_diagnostic');
  assert.equal(result.start.comp.id, 'poo');
  assert.ok(result.margin > 0 && result.margin < 50);
  assert.doesNotThrow(() => validateImportPayload(state));
});

test('la clasificación sigue la tabla de la especificación 03_01', () => {
  assert.equal(smart.classify(0, 0, 0), 'not_evaluated');
  assert.equal(smart.classify(2, 0, 0), 'mastered_diagnostic');
  assert.equal(smart.classify(2, 0, 1), 'partial');
  assert.equal(smart.classify(1, 1, 0), 'partial');
  assert.equal(smart.classify(0, 2, 0), 'needs_reinforcement');
  assert.equal(smart.classify(1, 2, 0), 'needs_reinforcement');
});

test('las respuestas históricas cuentan sin duplicarse en el diagnóstico nuevo', () => {
  const state = createDefaultState();
  state.diagnosticAnswers.lectura = '3';
  const answers = smart.answersOf(state);
  assert.equal(answers.lectura.selectedOptionId, 'opt_a');
  assert.ok(smart.isCorrect(smart.byId.get('lectura'), answers.lectura));
  assert.deepEqual(state.competencyAssessment.answers, {});
});

test('la edad se calcula por fecha local y exige 18 años cumplidos', () => {
  const today = new Date(2026, 11, 7);
  assert.equal(accountRules.ageOn('2008-12-07', today), 18);
  assert.equal(accountRules.ageOn('2008-12-08', today), 17);
  assert.equal(accountRules.ageOn('2010-02-30', today), null);
  assert.equal(accountRules.ageOn('07/12/2000', today), null);
  const base = {username: 'ana.dev', email: 'ana@correo.com', password: 'una frase larga y mía'};
  assert.deepEqual(accountRules.validateSignup({...base, birthdate: '2008-12-07'}, today), {});
  assert.match(accountRules.validateSignup({...base, birthdate: '2008-12-08'}, today).birthdate, /18 años/);
  assert.match(accountRules.validateSignup({...base, birthdate: '2027-01-01'}, today).birthdate, /posterior/);
  assert.match(accountRules.validateSignup({...base, birthdate: ''}, today).birthdate, /fecha de nacimiento/);
});

test('usuario, correo y contraseña usan reglas comprensibles sin composición arbitraria', () => {
  const today = new Date(2026, 11, 7);
  const ok = {username: 'ana_dev-1', email: 'ana@correo.com', birthdate: '1999-01-01', password: 'correcto caballo batería 🔋'};
  assert.deepEqual(accountRules.validateSignup(ok, today), {});
  const errors = values => accountRules.validateSignup({...ok, ...values}, today);
  assert.ok(errors({username: 'ab'}).username);
  assert.ok(errors({username: '.ana'}).username);
  assert.ok(errors({username: 'josé'}).username);
  assert.ok(errors({email: 'ana@correo'}).email);
  assert.ok(errors({email: 'ana correo.com'}).email);
  assert.match(errors({password: 'corta'}).password, /Te faltan 7/);
  assert.ok(errors({password: 'aaaaaaaaaaaaaa'}).password);
  assert.ok(errors({username: 'estudiante2026', password: 'ESTUDIANTE2026'}).password);
  assert.ok(errors({password: 'x'.repeat(64) + 'y'.repeat(65)}).password);
  assert.equal(errors({password: 'solo minusculas largas'}).password, undefined);
  assert.deepEqual(accountRules.validateLogin({identifier: '', password: ''}), {
    identifier: 'Escribe tu usuario o tu correo.', password: 'Escribe tu contraseña.'
  });
  assert.deepEqual(accountRules.validateRecovery({email: 'ana@correo.com'}), {});
});

test('el resaltado del editor escapa el código del estudiante y marca los tokens', () => {
  const html = codeEditor.highlight('print("<b>&") # <i>\nif x > 3:\n    total = 42', 'python');
  assert.ok(!html.includes('<b>') && !html.includes('<i>'));
  assert.ok(html.includes('&lt;b&gt;&amp;'));
  assert.ok(html.includes('<span class="tk-builtin">print</span>'));
  assert.ok(html.includes('<span class="tk-com"># &lt;i&gt;</span>'));
  assert.ok(html.includes('<span class="tk-key">if</span>'));
  assert.ok(html.includes('<span class="tk-num">42</span>'));
  const js = codeEditor.highlight('const s = `a<${b}>`; // fin', 'javascript');
  assert.ok(js.includes('<span class="tk-key">const</span>'));
  assert.ok(!js.includes('<${b}>'));
});
