const {test} = require('node:test');
const assert = require('node:assert/strict');
const owner = require('../docs/catalogs/leetcode_catalog.json');
const catalog = require('../assets/js/practice-catalog');
const {createStorage,createDefaultState,migrateState,exportState} = require('../assets/js/storage');
const {createStudySession} = require('../assets/js/study-session');

function previousState() {
  const {lessons,drafts,externalPractice,diagnosticAnswers,evidence,...state} = createDefaultState();
  state.schemaVersion = 2;
  state.profile.status = 'in_progress';
  state.checks.w4 = true;
  state.notes = 'Python · 注';
  state.competencyAssessment.answers.antigua = {selectedOptionId:null,isDontKnow:true,answeredAt:null};
  return state;
}

test('v2 se migra sin escrituras al leer y conserva perfil, historial y diagnóstico al exportar', () => {
  const old = previousState();
  let raw = JSON.stringify(old);
  const backend = {getItem:()=>raw,setItem:(_,value)=>{raw=value;}};
  const storage = createStorage(backend);
  const result = storage.loadState();
  assert.ok(result.ok);
  assert.equal(raw,JSON.stringify(old));
  const expected = {...old,schemaVersion:4,lessons:{},drafts:{},externalPractice:{},diagnosticAnswers:{},evidence:{verified:{},readings:{},courses:{}}};
  assert.deepEqual(result.state,expected);
  assert.deepEqual(JSON.parse(exportState(result.state)),expected);
  assert.ok(storage.saveState(result.state).ok);
  assert.deepEqual(JSON.parse(raw),expected);
});

test('50 identificadores, 47 orígenes, orden, variantes, playlists y materiales coinciden con el catálogo', () => {
  assert.equal(catalog.external.length,50);
  assert.equal(Object.keys(catalog.sources).length,47);
  assert.equal(catalog.exercises.size,catalog.original.length + catalog.external.length);
  assert.deepEqual(catalog.owner.categories,owner.categories);
  assert.deepEqual(catalog.owner.resources,owner.complementaryResources);
  for (const [i,p] of catalog.external.entries()) {
    const a = owner.activities[i];
    assert.deepEqual([p.id,p.order,p.categoryId,p.source,p.title,p.variant,p.sameSourceAs,catalog.sources[p.source].url],
      [a.id,a.order,a.categoryId,a.sourceSlug,a.title,a.variant,a.sameSourceAs,a.url]);
    assert.equal(p.playlist,owner.categories.find(c=>c.id===a.categoryId).playlistUrl);
    assert.ok(p.task && p.prerequisites && p.hints.length>=2 && p.cases.length>=2);
    assert.equal(new Set(p.cases.map(catalog.caseId)).size,p.cases.length);
    assert.ok(p.difficulty && catalog.course.topics.some(t=>t.id===p.topic));
    for (const lang of ['python','javascript']) assert.match(p.starters[lang],/\n/);
    for (const [args,output] of p.cases) { assert.ok(Array.isArray(JSON.parse(args))); JSON.parse(output); }
  }
  assert.notDeepEqual(catalog.external[8].cases,catalog.external[9].cases);
});

test('visitar y retomar por id no suma evidencias; comprobar y editar invalida solo los casos del borrador', () => {
  const state = createDefaultState();
  const study = createStudySession(state);
  const topic = catalog.course.topics[0];
  const challenge = catalog.exercises.get(topic.challenge);
  const record = study.lesson(topic.id);
  assert.deepEqual(state.lessons,{});
  record.step=7; study.remember(topic);
  assert.deepEqual(state.lessons[topic.id].evidence,[]);
  record.step=4; record.choice=topic.answer; study.checkLesson(topic,'grade');
  record.step=5; record.prediction=topic.expected; study.checkLesson(topic,'predict');
  study.editCode(challenge,challenge.solution);
  for (const [i,[,expected]] of challenge.cases.entries()) assert.ok(study.compareCase(challenge,i,expected));
  const restored=createStudySession(JSON.parse(exportState(state)));
  assert.equal(restored.lesson(topic.id).step,5);
  assert.deepEqual(restored.evidence(topic,challenge),[true,true,true]);
  restored.editCode(challenge,challenge.solution+' # cambio');
  assert.deepEqual(restored.evidence(topic,challenge),[true,true,false]);
});

test('las variantes, lenguajes, autodeclaraciones y casos manuales sobreviven a restaurar un respaldo', async () => {
  const state=createDefaultState(), study=createStudySession(state);
  const [lower,upper] = catalog.external.slice(8,10);
  study.editCode(upper,'# borrador distinto');
  study.editCode(upper,'// alternativa','javascript');
  study.editCode(lower,'# minúsculas');
  study.setStatus(upper,'review');
  const q=catalog.course.diagnostic[1]; study.diagnosis.set(q.id,{value:1,submitted:true}); study.recordDiagnostic(q);
  let raw;
  const storage=createStorage({getItem:()=>raw??null,setItem:(_,s)=>{raw=s;}});
  storage.loadState();
  assert.ok((await storage.importState(exportState(state),()=>true)).ok);
  const restored=createStudySession(storage.loadState().state);
  assert.equal(restored.draft(lower).code,'# minúsculas');
  assert.equal(restored.draft(upper,'javascript').code,'// alternativa');
  assert.equal(restored.draft(upper).code,'# borrador distinto');
  assert.equal(restored.status(upper),'review');
  assert.equal(restored.status(lower),'practicing');
  assert.deepEqual(restored.diagnosis.get(q.id),{value:1,submitted:true});
});

test('rechaza evidencias inventadas, salidas contradictorias, lenguajes y actividades desconocidos', () => {
  const p=catalog.external[0], state=createDefaultState(), session=createStudySession(state);
  session.editCode(p,'# solución');
  session.compareCase(p,0,p.cases[0][1]);
  const invalidators=[
    s=>{s.externalPractice[p.id]='verified';},s=>{s.externalPractice.inventado='review';},
    s=>{s.drafts[p.id].ruby=s.drafts[p.id].python;},
    s=>{s.drafts[p.id].python.manualCases[catalog.caseId(p.cases[0])].output='erróneo';},
    s=>{s.drafts[p.id].python.code=catalog.starterFor(p,'python');},
    s=>{s.lessons.variables={lastActivity:'summary',visited:['summary'],evidence:['prediction'],choice:null,prediction:'',updatedAt:'2026-01-01'};},
    s=>{s.diagnosticAnswers.lectura=100;},
    s=>{Object.defineProperty(s.externalPractice,'__proto__',{value:'review',enumerable:true});}
  ];
  for (const change of invalidators) { const copy=structuredClone(state); change(copy); assert.throws(()=>migrateState(copy)); }
});

test('comparar salidas externas admite formato JSON y precisión de temperatura sin ejecutar el borrador', () => {
  const [temperature,addition] = catalog.external;
  assert.ok(catalog.matchesOutput(temperature,temperature.cases[0][1],'[283.150000003, 50]'));
  assert.equal(catalog.matchesOutput(temperature,temperature.cases[0][1],'[283.2, 50]'),false);
  assert.equal(catalog.matchesOutput(addition,'-5','"-5"'),false);
  assert.equal(catalog.matchesOutput(addition,'-5','1 - 6'),false);
});
