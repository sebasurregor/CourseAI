const test = require('node:test');
const assert = require('node:assert/strict');
const { topics, diagnostic } = require('../assets/js/curriculum');
const problems = require('../assets/js/problems');
const academy = require('../assets/js/academy');
const { createStudySession } = require('../assets/js/study-session');

test('el catálogo vincula cada lección con práctica progresiva y un reto propio', () => {
  assert.equal(new Set(problems.map(p => p.id)).size, 100);
  for (const topic of topics) {
    if (topic.id === 'entorno') {
      assert.ok(problems.some(p=>p.id===topic.challenge && p.level==='Inicial'));
      continue;
    }
    const group = problems.filter(p => p.topic === topic.id);
    assert.ok(group.length >= 2 && group.length <= 4);
    assert.ok(group.find(p => p.id === topic.challenge));
    assert.ok(new Set(group.map(p => p.level)).size >= 2);
    assert.ok(topic.options[topic.answer]);
    for (const p of group) {
      assert.equal(p.language,topic.language || 'Python');
      assert.ok(p.cases.length >= 3 && p.hints.length >= 2 && p.reasoning);
    }
  }
  assert.equal(new Set(diagnostic.map(q => q.id)).size,diagnostic.length);
  for (const q of diagnostic) assert.ok(q.options[q.answer]);
});

test('Inicio reanuda la lección incompleta con la actividad más reciente', () => {
  const [entorno, terminal, git] = academy.route();
  const records = {
    [entorno.id]:{visited:['concept','diagram'], updatedAt:'2026-12-09T14:00:00Z'},
    [terminal.id]:{visited:['concept','example'], updatedAt:'2026-12-09T15:00:00Z'},
    [git.id]:{visited:['concept'], updatedAt:'2026-12-09T16:00:00Z'}
  };
  assert.equal(academy.resume([entorno, terminal, git], records), terminal);
  assert.equal(academy.resume([entorno, git], records), entorno);
  assert.equal(academy.resume([entorno, git], {}), entorno);
  assert.equal(academy.resume([], records), undefined);
});

test('explorar, leer el resumen o equivocarse conserva el contador en cero', () => {
  const study = createStudySession();
  for (const topic of topics) {
    const task = problems.find(p => p.id === topic.challenge);
    const record = study.lesson(topic.id);
    record.step = 7;
    record.choice = (topic.answer + 1) % topic.options.length;
    assert.equal(study.checkLesson(topic,'grade'),false);
    assert.equal(study.checkLesson(topic,'predict'),false);
    assert.deepEqual(study.evidence(topic,task),[false,false,false]);
  }
});

test('cada evidencia pertenece a un tema y solo cuenta una vez', () => {
  const study = createStudySession();
  const [topic,other] = topics;
  const record = study.lesson(topic.id);
  record.choice = topic.answer;
  record.prediction = topic.expected;
  assert.ok(study.checkLesson(topic,'grade'));
  assert.ok(study.checkLesson(topic,'grade'));
  assert.ok(study.checkLesson(topic,'predict'));
  assert.deepEqual(study.evidence(topic,problems.find(p => p.id === topic.challenge)),[true,true,false]);
  assert.deepEqual(study.evidence(other,problems.find(p => p.id === other.challenge)),[false,false,false]);
});

test('el reto manual exige un borrador y coincidencia de todas las salidas para ese código', () => {
  const study = createStudySession();
  const topic = topics[0];
  const task = problems.find(p => p.id === topic.challenge);
  assert.equal(study.compareCase(task,0,task.cases[0][1]),false);
  study.editCode(task,task.solution);
  assert.equal(study.compareCase(task,0,'otra salida'),false);
  for (const [i,[,expected]] of task.cases.entries()) assert.ok(study.compareCase(task,i,expected));
  assert.deepEqual(study.evidence(topic,task),[false,false,true]);
  study.editCode(task,task.solution + '\n# revisión');
  assert.equal(study.evidence(topic,task)[2],false);
  assert.equal(study.draft(task).outputs[0],task.cases[0][1]);
  assert.notEqual(createStudySession().draft(task).code,study.draft(task).code);
});
