const adaptivePlan = (() => {
  const targets = {
    Python: ['entorno','variables','operadores','condicionales','ciclo-while','funciones','listas','busqueda','excepciones-depuracion','clase-instancia'],
    JavaScript: ['js-modulos','js-valores','js-conversion','js-decisiones','js-bucles','js-funciones','js-arrays','js-buscar','js-excepciones','js-composicion'],
    Go: ['go-programa','go-programa','go-funciones','go-control','go-control','go-funciones','go-slices','go-maps','go-errores','go-structs'],
    Rust: ['rust-cargo','rust-mut','rust-funciones','rust-control','rust-control','rust-funciones','rust-option','rust-option','rust-result','rust-structs']
  };
  const names = {python:'Python',javascript:'JavaScript',go:'Go',rust:'Rust'};
  const weekly = {'2-4h':120,'5-7h':300,'8-10h':480,'10+h':600};
  function build({pending, profile, diagnostic, languageOf}) {
    const all = pending;
    const language = [...(profile.priorityLanguages || []), ...(profile.languages || []).map(item => item.id)]
      .map(id => names[id]).find(name => all.some(topic => languageOf(topic) === name)) || languageOf(all[0]) || 'Python';
    const route = all.filter(topic => languageOf(topic) === language);
    const rows = diagnostic.rows || [];
    const byId = new Map(route.map(topic => [topic.id, topic]));
    const remap = targets[language] || [];
    const reviews = rows.map((row, i) => ({row, topic: byId.get(remap[i])})).filter(({row,topic}) =>
      topic && ['needs_reinforcement','partial'].includes(row.status));
    reviews.sort((a,b) => Number(b.row.status === 'needs_reinforcement') - Number(a.row.status === 'needs_reinforcement'));
    // Los resultados sugieren un siguiente paso, pero no conceden evidencia ni ocultan lecciones.
    const demonstrated = new Set(rows.flatMap((row,i) => row.status === 'mastered_diagnostic' ? [remap[i]] : []));
    const experience = (profile.languages || []).find(item => names[item.id] === language)?.experience;
    const declared = experience && experience !== 'not_sure' ? experience : profile.declaredLevel;
    const transfer = ['solid_basic','intermediate'].includes(declared) && reviews.length === 0 && language === 'Python';
    const next = reviews[0]?.topic || (transfer ? byId.get('cadenas') : null) ||
      route.find(topic => !demonstrated.has(topic.id)) || route[0] || all[0];
    const minutes = profile.sessionMinutes || 30;
    const budget = weekly[profile.weeklyAvailability] || 0;
    const sessions = budget ? Math.max(1,Math.floor(budget/minutes)) : 0;
    return {language,next,reviews:[...new Map(reviews.map(entry=>[entry.topic.id,entry])).values()].slice(0,3),minutes,sessions,
      reason:reviews[0] ? 'El diagnóstico detectó una competencia para reforzar.'
        : transfer && next?.id === 'cadenas' ? 'Tu experiencia declarada sugiere comenzar con colecciones.'
        : 'Siguiente tema de tu ruta prioritaria.'};
  }
  return {build};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = adaptivePlan;
