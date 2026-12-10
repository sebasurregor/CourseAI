/* La posición y las evidencias se guardan por separado. Consultar el catálogo no escribe. */
function createStudySession(state = { lessons:{}, drafts:{}, externalPractice:{}, diagnosticAnswers:{} }, save = () => true) {
  const catalog = typeof module !== 'undefined' && module.exports ? require('./practice-catalog.js') : practiceCatalog;
  const lessons = new Map();
  const drafts = new Map();
  const diagnosis = new Map();
  for (const q of catalog.course.diagnostic) {
    if (Object.hasOwn(state.diagnosticAnswers,q.id)) {
      diagnosis.set(q.id,{value:q.options.indexOf(state.diagnosticAnswers[q.id]),submitted:true});
    }
  }
  function lesson(id) {
    if (!lessons.has(id)) {
      const stored = state.lessons[id];
      const topic = catalog.course.topics.find(t => t.id === id);
      const selected = stored ? topic.options.indexOf(stored.choice) : -1;
      lessons.set(id,{
        step: stored ? catalog.activities.indexOf(stored.lastActivity) : 0,
        choice: selected >= 0 ? selected : null, prediction:stored?.prediction ?? '',
        quizOK:stored?.evidence.includes('comprehension') ?? false,
        predictionOK:stored?.evidence.includes('prediction') ?? false
      });
    }
    return lessons.get(id);
  }
  function remember(topic) {
    const record = lesson(topic.id);
    const lastActivity = catalog.activities[record.step];
    const visited = new Set(state.lessons[topic.id]?.visited);
    visited.add(lastActivity);
    const evidence = [];
    if (record.quizOK) evidence.push('comprehension');
    if (record.predictionOK) evidence.push('prediction');
    state.lessons[topic.id] = {lastActivity,visited:[...visited],evidence,
      choice:topic.options[record.choice] ?? null,prediction:record.prediction,updatedAt:new Date().toISOString()};
    return save();
  }
  function draft(p, lang = 'python') {
    const key = p.id + '/' + lang;
    if (!drafts.has(key)) {
      const stored = state.drafts[p.id]?.[lang];
      const cases = p.cases.map(pair => stored?.manualCases[catalog.caseId(pair)]);
      drafts.set(key,{code:stored?.code ?? catalog.starterFor(p,lang),
        outputs:cases.map(c => c?.output ?? ''),matched:cases.map(c => c?.matches ?? false)});
    }
    return drafts.get(key);
  }
  function saveDraft(p,lang) {
    const entry = draft(p,lang);
    const manualCases = {};
    p.cases.forEach((pair,i) => {
      if (entry.outputs[i] || entry.matched[i]) manualCases[catalog.caseId(pair)] = {output:entry.outputs[i],matches:entry.matched[i]};
    });
    state.drafts[p.id] ??= {};
    state.drafts[p.id][lang] = {code:entry.code,manualCases};
    return save();
  }
  function editCode(p,value,lang = 'python') {
    const entry = draft(p,lang);
    if (entry.code === value) return;
    entry.code = value;
    entry.matched.fill(false);
    if (p.source && !state.externalPractice[p.id]) state.externalPractice[p.id] = 'practicing';
    saveDraft(p,lang);
  }
  function setOutput(p,index,output,lang = 'python') {
    const entry = draft(p,lang);
    entry.outputs[index] = output;
    entry.matched[index] = false;
    saveDraft(p,lang);
  }
  function compareCase(p,index,output,lang = 'python') {
    const entry = draft(p,lang);
    entry.outputs[index] = output;
    const edited = entry.code.trim() !== '' && entry.code.trim() !== catalog.starterFor(p,lang).trim();
    entry.matched[index] = edited && catalog.matchesOutput(p,p.cases[index][1],output);
    saveDraft(p,lang);
    return entry.matched[index];
  }
  function evidence(topic,challenge) {
    const current = lesson(topic.id);
    return [current.quizOK,current.predictionOK,draft(challenge).matched.every(Boolean)];
  }
  function checkLesson(topic,activity) {
    const record = lesson(topic.id);
    if (activity === 'grade' && record.choice === topic.answer) record.quizOK = true;
    else if (activity === 'predict' && record.prediction.trim() === topic.expected) record.predictionOK = true;
    else return false;
    remember(topic);
    return true;
  }
  function recordDiagnostic(q) {
    state.diagnosticAnswers[q.id] = q.options[diagnosis.get(q.id).value];
    save();
  }
  function status(p) {
    if (p.source) return state.externalPractice[p.id] ?? 'new';
    if (!state.drafts[p.id]) return 'new';
    return draft(p,catalog.languagesFor(p)[0]).matched.every(Boolean) ? 'manual' : 'practicing';
  }
  function setStatus(p,value) {
    if (value === 'new') delete state.externalPractice[p.id];
    else state.externalPractice[p.id] = value;
    save();
  }
  return {lesson,remember,draft,editCode,setOutput,compareCase,evidence,checkLesson,diagnosis,
    recordDiagnostic,status,setStatus};
}
if (typeof module !== 'undefined' && module.exports) module.exports = {createStudySession};
