/* Diagnóstico: portada → (perfil) → autopercepción + preguntas adaptativas → resultados.
   Todo el texto procede del banco local y se inserta escapado. */
function guideMascot(mood = 'happy') {
  const mouth = mood === 'think' ? '<path d="M53 64h14" stroke="#24405a" stroke-width="3" stroke-linecap="round"/>' :
    '<path d="M52 62q8 7 16 0" fill="none" stroke="#24405a" stroke-width="3" stroke-linecap="round"/>';
  return '<svg class="mascot" viewBox="0 0 120 110" aria-hidden="true"><ellipse cx="60" cy="102" rx="38" ry="5" fill="#1d3b5a" opacity=".12"/>' +
    '<path d="M12 96 52 22q8-13 16 0l40 74q2 6-5 6H17q-7 0-5-6z" fill="#7fb7e6"/><path d="M12 96 52 22q8-13 16 0l40 74q2 6-5 6H17q-7 0-5-6z" fill="url(#mascotShade)"/>' +
    '<path d="M45 35q7-10 15-10t15 10l-6 4-5-4-4 5-5-5-5 4z" fill="#fff"/><path d="M60 25V9" stroke="#24405a" stroke-width="2.5" stroke-linecap="round"/><path d="M60 9h13l-4 4 4 4H60" fill="#f6b73c"/>' +
    '<circle cx="48" cy="52" r="5.5" fill="#24405a"/><circle cx="72" cy="52" r="5.5" fill="#24405a"/><circle cx="50" cy="50" r="1.8" fill="#fff"/><circle cx="74" cy="50" r="1.8" fill="#fff"/>' +
    '<circle cx="40" cy="62" r="5" fill="#f4a3a8" opacity=".55"/><circle cx="80" cy="62" r="5" fill="#f4a3a8" opacity=".55"/>' + mouth +
    '<defs><linearGradient id="mascotShade" x1="0" x2="1"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#0b3a66" stop-opacity=".18"/></linearGradient></defs></svg>';
}
function createDiagnostic(root, app) {
  const {button, code} = studyUI;
  const esc = escapeStudy;
  const engine = smartDiagnostic;
  const selfNames = {si:'Sí, con seguridad', medio:'A medias', no:'Todavía no'};
  const selfIcons = {si:'M5 12l4 4 10-10', medio:'M5 12h14', no:'M7 7l10 10M17 7 7 17'};
  let pending = null;   // elección actual antes de comprobar
  let checked = null;   // pregunta comprobada que espera «Siguiente»
  const state = () => app.currentState();
  const ready = () => state().profile.status === 'completed';
  function header() {
    return studyUI.page({title:'Diagnóstico', subtitle:'Tu punto de partida en programación.',
      objective:'Mide lo que sabes hoy para recomendarte por dónde empezar. No es un examen: no hay notas ni penalizaciones.'});
  }
  function welcome() {
    pending = null; checked = null;
    const s = state();
    const prog = engine.progress(s);
    const done = s.competencyAssessment.status === 'completed';
    const started = prog.answered > 0 && !done;
    const facts = [['Unas 20–30 preguntas','Se adaptan a tus respuestas'],['15–20 minutos','Puedes pausar cuando quieras'],['10 competencias','Desde el entorno hasta los objetos']];
    root.innerHTML = header() + '<article class="diag-welcome surface"><div class="diag-hero">' + guideMascot() +
      '<div><div class="kicker">Diagnóstico adaptativo</div><h2>' + (done ? 'Tu diagnóstico está listo' : started ? 'Tienes un diagnóstico en curso' : '¿Quieres hacer tu diagnóstico?') + '</h2>' +
      '<p>' + (done ? 'Consulta tus resultados o repítelo cuando hayas avanzado.' : 'Te haré preguntas cortas de programación y, antes de cada tema, te preguntaré cómo te sientes con él. Al final verás qué dominas, qué conviene reforzar y por dónde empezar.') + '</p></div></div>' +
      '<ul class="diag-facts">' + facts.map(([a, b]) => '<li><strong>' + a + '</strong><span>' + b + '</span></li>').join('') + '</ul>' +
      (ready() ? '<div class="diag-cta">' +
          (done ? button('results', 'Ver mis resultados', true) + button('restart', 'Repetir diagnóstico') :
            button('begin', started ? 'Continuar · ' + prog.answered + ' respondidas' : 'Empezar diagnóstico', true)) + '</div>' :
        '<ol class="diag-steps"><li class="current"><strong>1 · Completa tu perfil</strong><span>Nivel, lenguajes y objetivos. Tarda un minuto.</span></li><li><strong>2 · Haz el diagnóstico</strong><span>Se desbloquea al terminar tu perfil.</span></li></ol>' +
        '<div class="diag-cta"><button type="button" class="btn primary" data-goto="perfil" data-open-profile>Completar mi perfil →</button>' +
        '<button type="button" class="btn" disabled aria-describedby="diagLocked">Empezar diagnóstico</button></div><p id="diagLocked" class="session-note">El diagnóstico usa tu perfil para personalizar las recomendaciones. Complétalo primero.</p>') +
      '</article>';
    root.onclick = event => {
      const key = event.target.closest('[data-key]')?.dataset.key;
      if (key === 'begin' && ready()) step(1);
      if (key === 'results') showResults(1);
      if (key === 'restart' && confirm('¿Repetir el diagnóstico? Tus respuestas anteriores se reemplazarán por las nuevas. Si quieres conservarlas, usa Respaldos → Exportar antes de continuar.')) {
        const s = state();
        s.competencyAssessment.answers = {};
        s.competencyAssessment.status = 'in_progress';
        s.competencyAssessment.updatedAt = new Date().toISOString();
        s.diagnosticAnswers = {};
        app.saveState();
        step(1);
      }
    };
    root.onchange = null;
  }
  function topbar(kind) {
    const prog = engine.progress(state());
    const pct = Math.min(100, Math.round(prog.answered / Math.max(prog.expected, 1) * 100));
    return '<div class="diag-top"><button type="button" class="icon-btn" data-key="pause" aria-label="Pausar y volver a la portada"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg></button>' +
      '<div class="diag-bar" role="progressbar" aria-label="Avance del diagnóstico" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>' +
      '<span class="diag-count">' + (kind === 'question' ? 'Pregunta ' + (prog.answered + (checked ? 0 : 1)) + ' de ~' + Math.max(prog.expected, prog.answered + 1) : prog.answered + ' respondidas') + '</span></div>';
  }
  function speech(text, mood) {
    return '<div class="diag-speech">' + guideMascot(mood) + '<p class="bubble">' + esc(text) + '</p></div>';
  }
  function step(direction = 0) {
    const s = state();
    const screen = engine.next(s);
    if (screen.kind === 'done') {
      if (s.competencyAssessment.status !== 'completed') { engine.finish(s); app.saveState(); }
      showResults(direction);
      return;
    }
    if (screen.kind === 'self') renderSelf(screen.comp);
    else if (screen.kind === 'closing') renderClosing();
    else renderQuestion(screen.item, screen.comp);
    app.nav.enter('diagnostico', root, direction);
  }
  function renderSelf(comp) {
    const statement = app.diagnostics[comp.self];
    root.innerHTML = topbar('self') + '<article class="diag-card surface">' +
      speech('Antes de las preguntas sobre ' + comp.name.toLowerCase() + ', ¿cómo te sientes con esta afirmación?', 'happy') +
      '<div class="kicker">Autopercepción · ' + esc(comp.name) + '</div><h2 tabindex="-1">«' + esc(statement) + '»</h2>' +
      '<fieldset class="self-scale"><legend class="sr-only">Tu valoración</legend>' + Object.entries(selfNames).map(([value, label]) =>
        '<label><input type="radio" name="self" value="' + value + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + selfIcons[value] + '"/></svg><span>' + label + '</span></label>').join('') +
      '</fieldset><p class="diag-note">Tu respuesta no cambia la puntuación: sirve para comparar lo que sientes con lo que demuestras.</p>' +
      '<div class="diag-actions"><button type="button" class="btn primary" data-key="save-self" disabled aria-describedby="selfHelp">Continuar</button><small id="selfHelp">Elige una opción para continuar.</small></div></article>';
    root.onchange = e => {
      if (e.target.name !== 'self') return;
      const go = root.querySelector('[data-key=save-self]');
      go.disabled = false; go.removeAttribute('aria-describedby'); root.querySelector('#selfHelp').textContent = '';
    };
    root.onclick = e => {
      const key = e.target.closest('[data-key]')?.dataset.key;
      if (key === 'pause') welcome();
      if (key === 'save-self') {
        const value = root.querySelector('input[name=self]:checked')?.value;
        if (!value) return;
        state().diagnosis[comp.self] = value;
        app.saveState();
        step(1);
      }
    };
  }
  function renderClosing() {
    root.innerHTML = topbar('closing') + '<article class="diag-card surface">' +
      speech('¡Última pantalla! Cuéntame tu experiencia con estos temas complementarios.', 'happy') +
      '<div class="kicker">Autopercepción · Experiencia complementaria</div><h2 tabindex="-1">¿Cuánto se parecen a ti estas afirmaciones?</h2>' +
      '<div class="closing-list">' + engine.closingSelf.map(i => '<fieldset class="closing-row"><legend>' + esc(app.diagnostics[i]) + '</legend><div class="segmented">' +
        Object.entries(selfNames).map(([value, label]) => '<label><input type="radio" name="closing-' + i + '" value="' + value + '"' + (state().diagnosis[i] === value ? ' checked' : '') + '><span>' + (value === 'si' ? 'Sí' : label) + '</span></label>').join('') +
        '</div></fieldset>').join('') + '</div>' +
      '<div class="diag-actions"><button type="button" class="btn primary" data-key="save-closing">Ver mis resultados</button><small id="closingHelp" role="status"></small></div></article>';
    root.onchange = null;
    root.onclick = e => {
      const key = e.target.closest('[data-key]')?.dataset.key;
      if (key === 'pause') welcome();
      if (key === 'save-closing') {
        const missing = engine.closingSelf.filter(i => !root.querySelector('input[name="closing-' + i + '"]:checked'));
        if (missing.length) { root.querySelector('#closingHelp').textContent = 'Responde ' + (missing.length === 1 ? 'la afirmación restante' : 'las ' + missing.length + ' afirmaciones restantes') + ' para ver tus resultados.'; return; }
        engine.closingSelf.forEach(i => { state().diagnosis[i] = root.querySelector('input[name="closing-' + i + '"]:checked').value; });
        app.saveState();
        step(1);
      }
    };
  }
  function renderQuestion(item, comp) {
    const answered = checked === item.id ? engine.answersOf(state())[item.id] : null;
    const letters = 'ABCD';
    // Orden visible rotado por pregunta (la correcta no siempre es la A); el valor sigue siendo el índice original.
    const options = engine.order(item).map((index, position) => ({value:String(index), letter:letters[position], text:item.options[index]}));
    options.push({value:'unsure', letter:'?', text:'No estoy seguro'});
    const chosen = answered ? (answered.isDontKnow ? 'unsure' : String(engine.optionIndex(answered.selectedOptionId))) : pending;
    root.innerHTML = topbar('question') + '<article class="diag-card surface"><div class="diag-meta"><span class="kicker">' + esc(comp.name) + '</span><span class="chip">' + esc(engine.types[item.type]) + '</span>' +
      '<span class="level" role="img" aria-label="Dificultad ' + item.level + ' de 3">' + [1,2,3].map(n => '<i' + (n <= item.level ? ' class="on"' : '') + '></i>').join('') + '</span></div>' +
      '<h2 tabindex="-1">' + esc(item.title) + '</h2>' + (item.code ? code(item.code) : '') +
      '<fieldset class="diag-options"' + (answered ? ' disabled' : '') + '><legend class="sr-only">Elige una respuesta</legend>' + options.map(o => {
        let tone = '';
        if (answered) tone = o.value === String(item.answer) ? ' is-correct' : o.value === chosen ? ' is-wrong' : ' is-muted';
        return '<label class="diag-option' + (o.value === 'unsure' ? ' unsure' : '') + tone + '"><input type="radio" name="diag" value="' + o.value + '"' + (chosen === o.value ? ' checked' : '') + '>' +
          '<span class="letter" aria-hidden="true">' + o.letter + '</span><span class="text">' + esc(o.text) + '</span>' +
          (tone === ' is-correct' ? '<span class="mark">✓ Correcta</span>' : tone === ' is-wrong' ? '<span class="mark">✗ Tu respuesta</span>' : '') + '</label>';
      }).join('') + '</fieldset>' + feedback(item, answered, chosen) +
      '<div class="diag-actions">' + (answered ? button('next', 'Siguiente →', true) :
        '<button type="button" class="btn primary" data-key="check"' + (pending === null ? ' disabled aria-describedby="checkHelp"' : '') + '>Comprobar</button><small id="checkHelp">' + (pending === null ? 'Elige una opción o «No estoy seguro».' : '') + '</small>') + '</div></article>';
    root.onchange = e => {
      if (e.target.name !== 'diag') return;
      pending = e.target.value;
      const go = root.querySelector('[data-key=check]');
      if (go) { go.disabled = false; go.removeAttribute('aria-describedby'); root.querySelector('#checkHelp').textContent = ''; }
    };
    root.onclick = e => {
      const key = e.target.closest('[data-key]')?.dataset.key;
      if (key === 'pause') welcome();
      if (key === 'check' && pending !== null) {
        engine.record(state(), item, pending === 'unsure' ? 'unsure' : Number(pending));
        app.saveState();
        checked = item.id; pending = null;
        renderQuestion(item, comp);
        root.querySelector('.diag-feedback')?.focus({preventScroll:true});
      }
      if (key === 'next') { checked = null; pending = null; step(1); }
    };
  }
  function feedback(item, answered, chosen) {
    if (!answered) return '';
    const correctText = item.options[item.answer];
    if (chosen === String(item.answer)) {
      return '<div class="diag-feedback good" tabindex="-1" role="status"><strong>✓ ¡Correcto!</strong><p>' + esc(item.why) + '</p></div>';
    }
    const wrong = chosen === 'unsure' ? 'No pasa nada: así sabemos qué conviene repasar.' : item.wrong[Number(chosen)] || 'Esta opción no cumple lo que pide el enunciado.';
    return '<div class="diag-feedback bad" tabindex="-1" role="status"><strong>' + (chosen === 'unsure' ? 'Marcaste «No estoy seguro»' : '✗ No es correcta') + '</strong><p>' + esc(wrong) + '</p>' +
      '<p class="right">La respuesta correcta es <mark>' + esc(correctText) + '</mark>. ' + esc(item.why) + '</p></div>';
  }
  const statusInfo = {
    mastered_diagnostic:['Dominada','good','M5 12l4 4 10-10'],
    partial:['En camino','mid','M5 12h14'],
    needs_reinforcement:['Para reforzar','low','M12 7v6m0 4h.01'],
    not_evaluated:['Sin evaluar','none','M8 12h8']
  };
  function showResults(direction = 0) {
    const s = state();
    const r = engine.results(s);
    const start = r.start;
    const startLabel = start ? (start.comp.start.lesson ? 'Lección · ' + curriculum.topics.find(t => t.id === start.comp.start.lesson).title : 'Unidad · ' + app.phases[start.comp.start.phase].title) : null;
    const contrast = row => {
      if (!row.self || !row.n) return '';
      if (row.self === 'si' && row.status === 'needs_reinforcement') return '<small class="contrast warn">Te sientes seguro, pero conviene repasar.</small>';
      if (row.self === 'no' && row.status === 'mastered_diagnostic') return '<small class="contrast good">¡Sabes más de lo que crees!</small>';
      return '<small class="contrast">Tu valoración: ' + esc(selfNames[row.self]) + '</small>';
    };
    root.innerHTML = header() + '<article class="diag-results surface"><div class="diag-hero">' + guideMascot() + '<div><div class="kicker">Resultado orientativo</div>' +
      '<h2>Nivel estimado: ' + esc(r.level || 'sin datos') + '</h2><p>' + r.correct + ' de ' + r.answered + ' respuestas correctas, ponderadas por dificultad. Margen aproximado ±' + r.margin + ' puntos: con pocas preguntas por tema la estimación puede cambiar.</p></div></div>' +
      (start ? '<div class="start-point"><div><span class="kicker">Tu punto de partida</span><strong>' + esc(start.comp.name) + '</strong><span>' + esc(startLabel) + '</span></div>' + button('start-here', 'Empezar aquí →', true) + '</div>' :
        '<div class="start-point"><div><span class="kicker">Tu punto de partida</span><strong>¡Base sólida en todas las competencias evaluadas!</strong><span>Continúa con la ruta de Aprender o practica en el Laboratorio.</span></div><button type="button" class="btn primary" data-goto="roadmap">Ir a Aprender →</button></div>') +
      '<h3>Evidencia por competencia</h3><ul class="comp-list">' + r.rows.map(row => {
        const [label, tone, icon] = statusInfo[row.status];
        return '<li class="comp-row ' + tone + '"><span class="comp-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="' + icon + '"/></svg></span><span class="comp-name"><strong>' + esc(row.comp.name) + '</strong>' + contrast(row) + '</span>' +
          '<span class="comp-evidence">' + row.c + '/' + row.n + ' correctas' + (row.d ? ' · ' + row.d + ' sin seguridad' : '') + '</span><span class="comp-status">' + label + '</span></li>';
      }).join('') + '</ul>' +
      '<p class="session-note">«Dominada» exige al menos dos aciertos, un 85 % de precisión y ninguna respuesta «No estoy seguro». Es una estimación de este diagnóstico, no una calificación.</p>' +
      '<div class="diag-cta">' + button('review-welcome', 'Volver a la portada') + '<button type="button" class="btn" data-goto="ejercicios">Practicar en el Laboratorio</button></div></article>';
    root.onchange = null;
    root.onclick = e => {
      const key = e.target.closest('[data-key]')?.dataset.key;
      if (key === 'review-welcome') { welcome(); app.nav.enter('diagnostico', root, -1); }
      if (key === 'start-here' && start) {
        if (start.comp.start.lesson) app.openLesson(start.comp.start.lesson);
        else app.openUnit(start.comp.start.phase);
      }
    };
    if (direction) app.nav.enter('diagnostico', root, direction);
    app.refreshHome();
  }
  return {welcome, reset: welcome, results: showResults};
}
