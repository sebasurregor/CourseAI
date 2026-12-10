/* Plantillas para contenido del catálogo local. Los borradores se asignan a .value. */
function escapeStudy(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
}
const studyUI = {
  title(name, description) {
    return '<header class="studio-title"><h1>' + escapeStudy(name) + '</h1><p>' + escapeStudy(description) + '</p></header>';
  },
  button(key, label, primary = false) {
    return '<button type="button" data-key="' + escapeStudy(key) + '" class="btn' + (primary ? ' primary' : '') + '">' + escapeStudy(label) + '</button>';
  },
  /* Cabecera común de cada sección: volver al origen, contexto, título y objetivo. */
  page({title, subtitle, objective, context = 'Mi espacio'}) {
    return '<div class="page-nav"><button type="button" class="back-pill" data-app-back hidden>← Volver</button><span class="page-context">' + escapeStudy(context) + '</span></div>' +
      '<header class="studio-title"><h1>' + escapeStudy(title) + '</h1>' + (subtitle ? '<p>' + escapeStudy(subtitle) + '</p>' : '') + '</header>' +
      (objective ? studyUI.goal(objective) : '');
  },
  goal(text, label = 'Objetivo') {
    return '<div class="page-goal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4q4-2 8 0t7 0v10q-3 2-7 0t-8 0"/></svg><div><strong>' + escapeStudy(label) + '</strong><p>' + escapeStudy(text) + '</p></div></div>';
  },
  code(text) { return '<pre class="sample"><code>' + escapeStudy(text) + '</code></pre>'; },
  cover(kind) {
    const shapes = {
      variables:'<rect x="48" y="27" width="96" height="73" rx="14"/><rect x="63" y="16" width="96" height="73" rx="14"/><rect x="78" y="5" width="96" height="73" rx="14"/><path d="m104 32-9 9 9 9m43-18 9 9-9 9m-22-23-7 27"/>',
      operadores:'<path d="m22 73 66-38 66 38-66 38z m24-31 66-38 66 38-66 38z M75 49l67 38m-43-52 67 38m-89-8 66-38"/><circle cx="173" cy="26" r="9"/>',
      condicionales:'<path d="m95 7 31 22-31 22-31-22z M95 51v12H48v16m47-16h53v16"/><rect x="25" y="80" width="46" height="22" rx="7"/><rect x="125" y="80" width="46" height="22" rx="7"/>'
    };
    return '<svg class="concept-art" aria-hidden="true" viewBox="0 0 200 118"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">' + (shapes[kind] || shapes.variables) + '</g></svg>';
  },
  diagram(topic, alt) {
    const labels = alt ? topic.alternate : topic.diagram;
    return '<figure class="diagram"><svg role="img" aria-label="' + escapeStudy(labels.join(' → ').replaceAll('\n', ' ')) + '" viewBox="0 0 420 112"><path d="M54 56h308m-228-5 6 5-6 5m146-10 6 5-6 5" fill="none" stroke="currentColor"/>' +
      labels.map((label,i) => {
        const x = 64+i*145;
        const lines = label.split('\n');
        const text = lines.map((line,j)=>'<tspan x="'+x+'" y="'+(lines.length===1 ? 61 : 53+j*17)+'">'+escapeStudy(line)+'</tspan>').join('');
        return '<rect x="'+(x-60)+'" y="34" width="120" height="44" rx="12"/><text text-anchor="middle">'+text+'</text>';
      }).join('') +
      '</svg><figcaption>' + escapeStudy(alt ? topic.alternateText : topic.diagramText) + '</figcaption></figure>';
  },
  choices(prefix, options, selected, legend) {
    return '<fieldset class="answer-options"><legend>' + escapeStudy(legend) + '</legend>' + options.map((value,i) =>
      '<label for="' + prefix+i + '"><span>' + escapeStudy(value) + '</span><input id="' + prefix+i + '" type="radio" name="' + prefix + '" value="' + i + '"' + (selected === i ? ' checked' : '') + '></label>').join('') + '</fieldset>';
  },
  report(root, message) { root.querySelector('.response').textContent = message; }
};
function createStudio(deps) {
  let session;
  const nav = createStudioNavigation(deps.showView);
  const learn = document.getElementById('learnStudio');
  const lab = document.getElementById('labStudio');
  const diag = document.getElementById('diagStudio');
  const lib = document.getElementById('libraryStudio');
  const common = { ...deps, nav, session:() => session };
  const reading = createLibrary(lib, common);
  common.openReferences = reading.forLanguage;
  let origin = null;
  const course = createCourse(learn, common, (problem, topic, returnToProject) => {
    origin = returnToProject || (() => { course.open(topic); nav.restore('lesson-lab',learn); });
    laboratory.open(problem);
  });
  const laboratory = createLaboratory(lab, common, () => {
    if (!origin) return false;
    const returnToOrigin = origin;
    origin = null;
    returnToOrigin();
    return true;
  });
  common.openLesson = id => { const topic = curriculum.topics.find(t => t.id === id); if (topic) course.open(topic); };
  common.openUnit = phase => { course.openUnit(phase); nav.enter('roadmap', learn); };
  const diagnostic = createDiagnostic(diag, common);
  common.practiceTopic = id => { origin = null; laboratory.forTopic(id); };
  function overview(name) {
    if(name==='inicio')updateHome();
    if (name === 'roadmap') course.home();
    if (name === 'ejercicios') { origin = null; laboratory.home(); }
    if (name === 'recursos') reading.render();
    if (name === 'diagnostico') diagnostic.welcome();
  }
  const languageColors = {Python:'#3776ab',JavaScript:'#c99a00',SQL:'#387e9b',Go:'#00a3cc',Rust:'#b7410e'};
  const metaIcons = {
    lessons:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h11a3 3 0 0 1 3 3v11H7a3 3 0 0 1-3-3z"/></svg>',
    units:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 18 6-10 4 6 3-4 5 8z"/></svg>',
    code:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 7-5 5 5 5m8-10 5 5-5 5"/></svg>'
  };
  /* Progreso real por lenguaje: lecciones interactivas completadas sobre las disponibles. */
  function languageSummary(state) {
    return academy.languages.map(lang => {
      const units = academy.units.filter(u => u.language === lang);
      const ids = units.flatMap(u => u.topics);
      const done = ids.filter(id => academy.complete(curriculum.topics.find(t => t.id === id), session, state)).length;
      const exercises = problems.filter(problem=>problem.language===lang).length;
      return {lang, units: units.length, lessons: ids.length, done, exercises, pct: ids.length ? Math.round(done / ids.length * 100) : 0};
    });
  }
  function languageCards(state) {
    return '<header><h2>Progreso por lenguaje</h2><span>Lecciones interactivas completadas</span></header><div class="lang-grid">' +
      languageSummary(state).map(x => {
        const ready = x.lessons > 0;
        const meta = [
          ready ? metaIcons.lessons + x.lessons + ' lecciones' : metaIcons.lessons + 'Lecciones en preparación',
          x.units ? metaIcons.units + x.units + (x.units === 1 ? ' unidad' : ' unidades') : metaIcons.units + 'Mapa de recursos',
          x.exercises ? metaIcons.code + x.exercises + ' ejercicios' : ''
        ].filter(Boolean).map(m => '<span>' + m + '</span>').join('');
        return '<button type="button" class="lang-card" data-lang-open="' + x.lang + '" style="--lang-color:' + languageColors[x.lang] + '">' +
          '<span class="row"><span class="lang-logo">' + languageMark(x.lang) + '</span><span><strong>' + x.lang + '</strong><span class="status' + (ready ? '' : ' soon') + '">' +
          (ready ? x.done + ' de ' + x.lessons + ' lecciones' : 'Próximamente') + '</span></span>' + (ready ? '<span class="pct">' + x.pct + '%</span>' : '') + '</span>' +
          '<span class="meter' + (ready ? '' : ' pending') + '" ' + (ready ? 'role="progressbar" aria-label="Lecciones completadas de ' + x.lang + '" aria-valuemin="0" aria-valuemax="' + x.lessons + '" aria-valuenow="' + x.done + '"' : 'aria-hidden="true"') +
          ' style="--value:' + x.pct + '%"><i></i></span><span class="meta">' + meta + '</span></button>';
      }).join('') + '</div>';
  }
  function updateHome() {
    const records = deps.currentState().lessons;
    const state=deps.currentState();
    const pending=academy.route().filter(t=>!academy.complete(t,session,state));
    const finished=curriculum.topics.length-pending.length;
    const minutes=academy.remaining(session,state);
    const hours={'2-4h':3,'5-7h':6,'8-10h':9,'10+h':10}[state.profile.weeklyAvailability];
    const solved=problems.filter(p=>academy.isVerified(p.id,session)).length;
    document.getElementById('profileProgress').innerHTML='<div><strong>'+finished+' / '+curriculum.topics.length+'</strong><span>Lecciones completadas</span></div><div><strong>'+solved+'</strong><span>Ejercicios verificados</span></div>';
    const stats=[[finished+' / '+curriculum.topics.length,'Lecciones completadas'],[solved+' / '+problems.length,'Ejercicios verificados'],[academy.readings.size,'Lecturas registradas'],[minutes+' min','Tiempo estimado restante']];
    const metrics=document.getElementById('academyMetrics');
    const previousProgress = new Map([...metrics.querySelectorAll('[role=progressbar]')].map(node=>
      [node.getAttribute('aria-label'),Number(node.getAttribute('aria-valuenow'))]));
    metrics.innerHTML='<div class="section-title"><h2>Tu avance</h2></div><div class="learning-metrics">'+stats.map(([n,label],i)=>'<div><i aria-hidden="true">'+['◉','‹›','▤','◷'][i]+'</i><strong>'+n+'</strong><span>'+label+'</span></div>').join('')+'</div><p class="session-note">'+(hours?'Aproximadamente '+Math.ceil(minutes/(60*hours))+' semanas a tu ritmo.':'Define tu disponibilidad en el perfil para estimar las semanas.')+' La estimación incluye las lecciones y 60 minutos orientativos para integrar y probar el gestor de Cima.</p>';
    const progress=document.createElement('section');
    progress.className='language-progress';
    progress.setAttribute('aria-label','Progreso por lenguaje');
    progress.innerHTML=languageCards(state);
    progress.onclick=e=>{
      const lang=e.target.closest('[data-lang-open]')?.dataset.langOpen;
      if(!lang)return;
      course.setLanguage(lang);
      nav.enter('roadmap',learn);
    };
    const badges=document.createElement('section');
    badges.className='badges';
    badgeCatalog.render(badges,state,session,{compact:true,limit:4,title:'Insignias recientes',headingId:'homeBadgesHeading'});
    metrics.append(progress,badges);
    for (const meter of progress.querySelectorAll('[role=progressbar]')) {
      summitMotion.progress(meter.querySelector('i'),previousProgress.get(meter.getAttribute('aria-label')),
        Number(meter.getAttribute('aria-valuenow')));
    }
    const profileBadges=document.getElementById('profileBadges');
    if(profileBadges)badgeCatalog.render(profileBadges,state,session);
    /* «Continuar» solo cuando la lección tiene avance real guardado; si no, «Empezar». */
    const plan = adaptivePlan.build({pending, profile:state.profile, diagnostic:smartDiagnostic.results(state),
      languageOf:t=>t && academy.unitFor(t.id)?.language});
    const resumed = academy.resume(pending, records);
    const topic = records[resumed?.id]?.visited.some(id=>id !== 'concept') ? resumed : plan.next;
    if (plan.next && (state.profile.status === 'completed' || plan.reviews.length)) {
      const panel = document.createElement('section');
      panel.className = 'unit-preview';
      panel.innerHTML = '<h3>Plan de '+escapeStudy(plan.language)+'</h3><p>' +
        escapeStudy(plan.reason) + (plan.sessions ? ' '+plan.sessions+' sesiones orientativas de '+plan.minutes+' min por semana.' : '') +
        '</p><div class="unit-actions">'+studyUI.button('plan-'+plan.next.id,plan.next.short)+
        plan.reviews.filter(({topic})=>topic.id!==plan.next.id).map(({topic})=>studyUI.button('plan-'+topic.id,'Repasar '+topic.short)).join('')+'</div>';
      panel.onclick = e => {
        const id = e.target.closest('[data-key]')?.dataset.key.slice(5);
        const chosen = pending.find(item=>item.id===id);
        if (chosen) course.open(chosen,true);
      };
      metrics.append(panel);
    }
    const record = topic && records[topic.id];
    const started = Boolean(record && (record.evidence.length || record.visited.some(id => id !== 'concept')));
    const button = document.getElementById('nextButton');
    button.removeAttribute('data-goto');
    const position = started ? practiceCatalog.activities.indexOf(record.lastActivity) + 1 : 0;
    const unit = topic && academy.unitFor(topic.id);
    document.getElementById('focusPhase').textContent = unit ? unit.language+' · '+worlds[unit.phase][0] + (started ? ' · actividad '+position+' de '+practiceCatalog.activities.length : '') : '';
    document.getElementById('nextTitle').textContent = topic?.title || 'Practica a tu ritmo';
    document.getElementById('nextDescription').textContent = topic?.objective || 'Elige un taller y contrasta tus resultados con casos de prueba.';
    button.textContent = topic ? (started ? 'Continuar lección →' : 'Empezar lección →') : 'Abrir laboratorio →';
    if (!pending.some(t => academy.unitFor(t.id)?.language === 'Python') && !academy.isVerified('gestor-cima',session) && !started) {
      document.getElementById('focusPhase').textContent = 'Python · Cima';
      document.getElementById('nextTitle').textContent = 'Comprobar el gestor integrado';
      document.getElementById('nextDescription').textContent = 'Reúne tus reglas y prueba cómo se recuperan las tareas desde JSON.';
      button.textContent = 'Abrir gestor →';
      button.onclick = () => { origin = null; laboratory.open(practiceCatalog.exercises.get('gestor-cima')); };
      return;
    }
    button.onclick = () => {
      if (topic) course.open(topic, true);
      else { overview('ejercicios'); nav.enter('ejercicios',lab); }
    };
  }
  common.refreshHome = updateHome;
  function start() {
    stopRuntimes();
    academy.bind(deps.currentState(),() => deps.saveState(false));
    session = createStudySession(deps.currentState(),() => deps.saveState(false));
    origin = null;
    course.home(); laboratory.home(); diagnostic.reset(); reading.render();
  }
  return {overview, start, updateHome, openUnit:course.openUnit};
}
