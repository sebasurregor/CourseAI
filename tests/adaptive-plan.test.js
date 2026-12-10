const test = require('node:test');
const assert = require('node:assert/strict');
const {build} = require('../assets/js/adaptive-plan');
const {topics} = require('../assets/js/curriculum');
const route = ids => ids.map(id => topics.find(topic=>topic.id===id));
const languageOf = t => t && (t.language || 'Python');

test('el plan prioriza el idioma elegido y recomienda la competencia demostrada más débil', () => {
  const pending = route(['variables','js-valores','js-excepciones']);
  const profile = {priorityLanguages:['javascript'],sessionMinutes:45,weeklyAvailability:'2-4h'};
  const rows = Array.from({length:10},()=>({status:'not_evaluated'}));
  rows[1] = {status:'mastered_diagnostic'};
  rows[8] = {status:'needs_reinforcement'};
  const plan = build({pending,profile,diagnostic:{rows},languageOf});
  assert.equal(plan.language,'JavaScript');
  assert.equal(plan.next.id,'js-excepciones');
  assert.equal(plan.sessions,2);
  assert.deepEqual(plan.reviews.map(({topic})=>topic.id),['js-excepciones']);
  assert.equal(pending.length,3);
});
test('el nivel declarado orienta el punto de partida sin completar lecciones', () => {
  const pending = route(['entorno','variables','cadenas']);
  const plan = build({pending,profile:{declaredLevel:'intermediate'},diagnostic:{},languageOf});
  assert.equal(plan.next.id,'cadenas');
  assert.equal(plan.sessions,0);
  assert.equal(pending[0].id,'entorno');
});
