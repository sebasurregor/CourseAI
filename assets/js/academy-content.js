/* Common catalog format. Programs are inert data until opened in the existing Laboratory. */
const academyContent = (() => {
  function lesson(language, id, short, concept, docs, question, options, answer, scenarios, workshops, details = {}) {
    const [first, second, prediction] = scenarios;
    const topic = {
      id, language, title: short, short, symbol: {JavaScript:'{}', SQL:'▤', Go:'→', Rust:'◇'}[language],
      requires: details.requires || 'Las lecciones anteriores de esta ruta.',
      objective: details.objective || workshops[1].task.split('. ')[0],
      concept, docs: {label: 'Documentación · ' + short, url: docs}, reading: details.reading || question,
      diagram: first.flow, alternate: second.flow, diagramText: first.explain, alternateText: second.explain,
      alternateCode: second.code,
      code: first.code, output: first.output, explanation: first.explain,
      question, options, answer, why: details.why || first.explain,
      practice: 'Aplica la regla a una entrada nueva y predice la salida.', practiceCode: prediction.code, expected: prediction.output,
      practiceWhy: prediction.explain, challenge: workshops[1].id, takeaway: details.takeaway || second.explain,
      demonstration: details.demonstration || null, search: details.search || short
    };
    return {topic, workshops: workshops.map(workshop => ({...workshop, language, topic: id})),
      depth: {ideas: [concept, first.explain, second.explain], question, search: topic.search, temas: [],
        sources: [{title: topic.docs.label, author: details.publisher || language, where: short, focus: topic.reading, url: docs},
          ...(details.references || [])]}};
  }
  const scenario = (flow, explain, code, output) => ({flow, explain, code, output: String(output)});
  function workshop(id, level, title, task, constraints, starter, solution, cases, hints, reasoning, command) {
    return {id, level, title, task, constraints, starter, solution, cases, hints, reasoning, command};
  }
  function taskList(actions) {
    const tareas = new Map();
    for (const [accion,texto] of actions) {
      const titulo = texto.trim();
      if (!titulo || titulo.length > 20) continue;
      if (accion === 'ALTA' && !tareas.has(titulo)) tareas.set(titulo,false);
      if (accion === 'CIERRA' && tareas.has(titulo)) tareas.set(titulo,true);
    }
    return [...tareas].map(([titulo,hecha])=>({titulo,hecha}));
  }
  return {lesson, scenario, workshop, taskList};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = academyContent;
