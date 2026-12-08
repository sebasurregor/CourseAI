/* Insignias derivadas de evidencias reales. No guardan estado propio: se recalculan
   a partir del progreso guardado (lecciones, ejercicios verificados y lecturas, esquema v4). */
const badgeCatalog = (() => {
  const glyphs = {
    compass:'M12 4a8 8 0 1 1-.01 0M15 9l-2 5-5 2 2-5z',
    flag:'M7 20V5q3-2 6 0t5 0v8q-2 2-5 0t-6 0',
    code:'m9 8-4 4 4 4m6-8 4 4-4 4',
    bulb:'M9 17h6m-5 3h4M12 4a5 5 0 0 0-3 9v2h6v-2a5 5 0 0 0-3-9z',
    eye:'M3 12q4-6 9-6t9 6q-4 6-9 6t-9-6zm9-3a3 3 0 1 1-.01 0',
    sprout:'M12 20v-8m0 0q-1-5-6-5 0 5 6 5m0 0q1-6 7-6 0 6-7 6',
    tree:'M12 3 7 10h3l-4 6h12l-4-6h3zM12 16v4',
    book:'M5 6q3-2 7 1 4-3 7-1v12q-3-2-7 1-4-3-7-1zM12 7v12',
    hands:'M6 13l3-3 2 2 5-5 2 2-7 7z',
    hammer:'m14 6 4 4-2 2-4-4zM12 8l-7 7 2 2 7-7',
    medal:'M12 9a5 5 0 1 1-.01 0M9 3l3 6 3-6M11 13.5l1-1v4',
    globe:'M12 4a8 8 0 1 1-.01 0M4 12h16M12 4q4 4 0 16M12 4q-4 4 0 16',
    braces:'M9 4q-3 0-3 3v2q0 3-2 3 2 0 2 3v2q0 3 3 3M15 4q3 0 3 3v2q0 3 2 3-2 0-2 3v2q0 3-3 3',
    table:'M4 5h16v14H4zM4 10h16M4 15h16M10 5v14'
  };
  function emblem(from, to, glyph) {
    const id = 'bg-' + glyph;
    return '<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + from + '"/><stop offset="1" stop-color="' + to + '"/></linearGradient></defs>' +
      '<path d="M32 3 57 17v30L32 61 7 47V17z" fill="url(#' + id + ')"/><path d="M32 8 52 19.5v25L32 56 12 44.5v-25z" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.5"/>' +
      '<g transform="translate(14 14) scale(1.5)" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' + glyphs[glyph] + '"/></g></svg>';
  }
  const evidenceCount = (state, kind) => Object.values(state.lessons).filter(l => l.evidence.includes(kind)).length;
  const fundamentals = ['variables', 'operadores', 'condicionales'];
  const jsRoute = ['js-valores', 'js-decisiones', 'js-bucles', 'js-funciones'];
  const sqlRoute = ['sql-consultas', 'sql-orden', 'sql-resumen', 'sql-uniones'];
  const list = [
    {id:'perfil', name:'Brújula lista', how:'Completa tu perfil académico.', colors:['#5aa9e6','#1f6fb2'], glyph:'compass',
      test:c => c.state.profile.status === 'completed'},
    {id:'diagnostico', name:'Punto de partida', how:'Termina el diagnóstico.', colors:['#7bc8a4','#22805a'], glyph:'flag',
      test:c => c.state.competencyAssessment.status === 'completed'},
    {id:'primer-programa', name:'Hola, mundo', how:'Supera todos los casos de un ejercicio.', colors:['#62c3d9','#167a99'], glyph:'code',
      test:c => c.verified >= 1},
    {id:'comprension', name:'Mente clara', how:'Acierta la pregunta de comprensión de dos lecciones.', colors:['#f6c453','#c98a00'], glyph:'bulb',
      test:c => evidenceCount(c.state, 'comprehension') >= 2, progress:c => Math.min(2, evidenceCount(c.state, 'comprehension')) + ' de 2'},
    {id:'prediccion', name:'Ojo de intérprete', how:'Predice correctamente la salida en dos lecciones.', colors:['#b39ddb','#6a4fb3'], glyph:'eye',
      test:c => evidenceCount(c.state, 'prediction') >= 2, progress:c => Math.min(2, evidenceCount(c.state, 'prediction')) + ' de 2'},
    {id:'valle', name:'Valle superado', how:'Completa la lección de preparación del entorno.', colors:['#a5d6a7','#4c9a52'], glyph:'sprout',
      test:c => c.completed.includes('entorno')},
    {id:'bosque', name:'Raíces firmes', how:'Completa las tres lecciones de fundamentos.', colors:['#8fbf8f','#2f6e4a'], glyph:'tree',
      test:c => fundamentals.every(id => c.completed.includes(id)),
      progress:c => fundamentals.filter(id => c.completed.includes(id)).length + ' de 3'},
    {id:'costa', name:'Costa explorada', how:'Completa las cuatro lecciones de JavaScript.', colors:['#ffd54f','#b98900'], glyph:'braces',
      test:c => jsRoute.every(id => c.completed.includes(id)),
      progress:c => jsRoute.filter(id => c.completed.includes(id)).length + ' de 4'},
    {id:'archipielago', name:'Islas conectadas', how:'Completa las cuatro lecciones de SQL.', colors:['#9fa8da','#3949ab'], glyph:'table',
      test:c => sqlRoute.every(id => c.completed.includes(id)),
      progress:c => sqlRoute.filter(id => c.completed.includes(id)).length + ' de 4'},
    {id:'lector', name:'Lector curioso', how:'Registra la lectura de una lección.', colors:['#f4a988','#c4572c'], glyph:'book',
      test:c => c.readings >= 1},
    {id:'taller5', name:'Manos en el código', how:'Supera los casos de cinco ejercicios.', colors:['#80cbc4','#1f7f74'], glyph:'hands',
      test:c => c.verified >= 5, progress:c => Math.min(5, c.verified) + ' de 5'},
    {id:'proyecto', name:'Constructor', how:'Entrega un proyecto de unidad.', colors:['#ffcc80','#d17a00'], glyph:'hammer',
      test:c => Object.keys(c.state.checks).some(k => /^p\d+_project$/.test(k) && c.state.checks[k])},
    {id:'unidad', name:'Unidad aprobada', how:'Obtén 2 de 3 o más en una evaluación de unidad.', colors:['#90caf9','#3361b8'], glyph:'medal',
      test:c => Object.values(c.state.quizScores).some(score => score >= 2)},
    {id:'poliglota', name:'Políglota', how:'Elige dos o más lenguajes en tu perfil.', colors:['#ce93d8','#8e3fa3'], glyph:'globe',
      test:c => c.state.profile.languages.length >= 2}
  ];
  function context(state, session) {
    return {
      state,
      verified: problems.filter(p => academy.isVerified(p.id, session)).length,
      readings: academy.readings.size,
      completed: curriculum.topics.filter(t => academy.complete(t, session, state)).map(t => t.id)
    };
  }
  function evaluate(state, session) {
    const c = context(state, session);
    return list.map(b => ({...b, earned: Boolean(b.test(c)), detail: b.progress ? b.progress(c) : ''}));
  }
  function card(b, compact) {
    const note = b.earned ? 'Conseguida' : b.detail ? 'Progreso · ' + b.detail : 'Por conseguir';
    return '<li class="badge-card ' + (b.earned ? 'earned' : 'locked') + '">' + emblem(b.colors[0], b.colors[1], b.glyph) +
      '<strong>' + escapeStudy(b.name) + '</strong>' + (compact ? '' : '<small>' + escapeStudy(b.how) + '</small>') +
      '<span class="state">' + (b.earned ? '✓ ' : '') + escapeStudy(note) + '</span></li>';
  }
  function render(target, state, session, {compact = false, limit = Infinity, title = 'Insignias', headingId = 'badgesHeading'} = {}) {
    const all = evaluate(state, session);
    const earned = all.filter(b => b.earned).length;
    const shown = [...all.filter(b => b.earned), ...all.filter(b => !b.earned)].slice(0, limit);
    target.innerHTML = '<header><h2 id="' + headingId + '">' + escapeStudy(title) + '</h2><span>' + earned + ' de ' + all.length + ' conseguidas</span></header>' +
      '<ul class="badge-grid">' + shown.map(b => card(b, compact)).join('') + '</ul>' +
      (limit < all.length ? '<p class="badge-more"><button type="button" class="btn" data-goto="perfil">Ver todas las insignias →</button></p>' : '');
    return {earned, total: all.length};
  }
  return {list, evaluate, render, emblem};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = badgeCatalog;
