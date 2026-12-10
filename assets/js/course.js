function createCourse(root, app, openChallenge) {
  const {title,button,code,cover,diagram,choices,report} = studyUI;
  const esc = escapeStudy;
  const steps = ['Concepto','Visualización','Código','Lectura','Comprensión','Práctica','Reto final','Resumen'];
  let language = 'Python';
  let selected = 0;
  let fromHome = false;
  function challenge(t) { return problems.find(p => p.id === t.challenge); }
  const LIBRARY_HINT = 'La búsqueda en tus libros funciona al abrir la academia con el servidor local (npm start) en este mismo equipo y después de ejecutar npm run library:index.';
  function node(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }
  /* «Profundiza con tus libros»: ideas propias y citas exactas (lesson-depth.js). Los fragmentos
     de la búsqueda vienen del índice privado de este equipo y solo se muestran aquí, con textContent. */
  function depthSection(t) {
    const depth = typeof lessonDepth === 'undefined' ? null : lessonDepth[t.id];
    if (!depth) return null;
    const section = node('section', 'lesson-depth');
    section.setAttribute('aria-labelledby', 'depth-title');
    const heading = node('h3', '', 'Profundiza con tus libros');
    heading.id = 'depth-title';
    section.append(node('div', 'kicker', 'Tu colección'), heading,
      node('p', 'depth-note', 'Puedes registrar la lectura al estudiar estas ideas. Los libros son opcionales.'));
    const ideas = node('ul', 'depth-ideas');
    for (const idea of depth.ideas) ideas.append(node('li', '', idea));
    const sources = node('ol', 'depth-sources');
    sources.setAttribute('aria-label', 'Dónde leer más');
    for (const source of depth.sources) {
      const item = node('li');
      const head = node('p', 'depth-book');
      head.append(node('strong', '', source.title), node('span', '', ' · ' + source.author + (source.edition ? ' · ' + source.edition : '')));
      const place = source.unit === 'sección' ? 'sección ' + source.page + ' del cuaderno'
        : source.printed ? 'pág. ' + source.printed + ' (PDF ' + source.page + ')' : 'pág. ' + source.page + ' del PDF';
      item.append(head, node('p', 'depth-where', source.where + (source.url ? '' : ' · ' + place)), node('p', 'depth-focus', 'Qué mirar: ' + source.focus));
      if (source.url) {
        const link = node('a', '', 'Abrir documentación ↗');
        link.href = source.url;
        link.target = '_blank';
        link.rel = 'noopener';
        item.append(link);
      }
      if (source.license) item.append(node('p', 'depth-id', source.license));
      sources.append(item);
    }
    const question = node('p', 'depth-question');
    question.append(node('strong', '', 'Para pensar'), node('span', '', depth.question));
    const results = node('div', 'depth-results');
    results.setAttribute('role', 'status');
    results.setAttribute('aria-live', 'polite');
    const more = node('button', 'btn depth-more', 'Buscar más en tus libros');
    more.type = 'button';
    more.onclick = async () => {
      if (typeof accountApi === 'undefined') { results.replaceChildren(node('p', 'depth-note', LIBRARY_HINT)); return; }
      more.disabled = true;
      results.replaceChildren(node('p', 'depth-note', 'Buscando en tu colección…'));
      try {
        const {items = []} = await accountApi.api.librarySearch(depth.search, depth.temas || []);
        if (!items.length) { results.replaceChildren(node('p', 'depth-note', 'No encontré páginas relacionadas en tu colección.')); return; }
        const list = node('ul', 'depth-hits');
        for (const hit of items.slice(0, 4)) {
          const row = node('li');
          row.append(node('strong', '', hit.titulo), node('span', 'depth-where', (hit.capitulo ? hit.capitulo + ' · ' : '') + (hit.formato === 'IPYNB' ? 'sección ' : 'pág. ') + hit.pagina +
            (hit.licencia ? ' · ' + hit.licencia : '')), node('p', '', hit.fragmento));
          list.append(row);
        }
        results.replaceChildren(node('p', 'depth-note', 'Páginas de tu colección (solo en este equipo):'), list);
      } catch (error) {
        const offline = error?.status === 0 || (error?.status === 404 && !error?.data?.error);
        results.replaceChildren(node('p', 'depth-note', offline ? LIBRARY_HINT : error.message));
      } finally {
        more.disabled = false;
      }
    };
    section.append(ideas, node('h4', '', 'Dónde leer más'), sources, question, more, results);
    return section;
  }
  /* Visualización paso a paso (lesson-traces.js): resalta la línea que va a ejecutarse y muestra
     variables, índices de las listas, llamadas en curso, valor devuelto y salida acumulada. */
  const traceSteps = new Map();
  function traceView(t) {
    const trace = typeof lessonTraces === 'undefined' ? null : lessonTraces[t.id];
    if (!trace) return null;
    const index = Math.min(traceSteps.get(t.id) ?? 0, trace.steps.length - 1);
    const step = trace.steps[index];
    const before = trace.steps[index - 1];
    const box = node('div', 'trace');
    const listing = node('pre', 'trace-code');
    const lines = node('code');
    trace.code.split('\n').forEach((text, i) => {
      // Amarillo: la línea que va a ejecutarse. Verde: la que acaba de ejecutarse (su efecto ya se ve en las variables).
      const row = node('span', 'trace-line' + (step.line === i + 1 ? ' is-current' : before?.line === i + 1 ? ' is-previous' : ''));
      if (step.line === i + 1) row.setAttribute('aria-current', 'step');
      row.append(node('span', 'trace-ln', String(i + 1)), node('span', '', text || ' '));
      lines.append(row);
    });
    listing.append(lines);
    listing.setAttribute('aria-label', 'Código del ejemplo; la línea resaltada es la siguiente en ejecutarse');
    const legend = node('p', 'trace-legend');
    legend.append(node('span', 'trace-key is-current', 'Siguiente línea'), node('span', 'trace-key is-previous', 'Recién ejecutada'));
    const state = node('div', 'trace-state');
    if (step.stack) state.append(node('p', 'trace-stack', 'Llamadas en curso: ' + step.stack.join(' → ')));
    const names = Object.entries(step.vars).filter(([name]) => !step.lists?.[name]);
    const vars = node('dl', 'trace-vars');
    for (const [name, value] of names) {
      const changed = before && before.vars[name] !== value && !step.stack === !before.stack;
      const pair = node('div', changed ? 'is-changed' : '');
      pair.append(node('dt', '', name), node('dd', '', value));
      vars.append(pair);
    }
    if (!names.length && !step.lists) vars.append(node('div', 'trace-empty', 'Aún no hay variables.'));
    state.append(node('h3', '', step.stack ? 'Variables de ' + step.stack.at(-1) : 'Variables'), vars);
    for (const [name, items] of Object.entries(step.lists || {})) {
      const old = before?.lists?.[name] || [];
      const strip = node('ol', 'trace-list');
      strip.setAttribute('aria-label', 'Lista ' + name + ' con ' + items.length + ' elementos');
      items.forEach((value, i) => {
        const cell = node('li', old[i] !== value ? 'is-changed' : '');
        cell.append(node('small', '', String(i)), node('span', '', value));
        strip.append(cell);
      });
      state.append(node('p', 'trace-list-name', name), strip);
    }
    if (step.returns !== undefined) state.append(node('p', 'trace-return', step.stack.at(-1) + ' devuelve ' + step.returns));
    state.append(node('h3', '', 'Salida'), node('pre', 'trace-out', step.out || ' '));
    const note = node('p', 'trace-note', step.note);
    note.setAttribute('role', 'status');
    const controls = node('div', 'trace-controls');
    const control = (key, label, disabled) => {
      const item = node('button', 'btn' + (key === 'trace-next' ? ' primary' : ''), label);
      item.type = 'button';
      item.dataset.key = key;
      item.disabled = disabled;
      return item;
    };
    controls.append(control('trace-prev', '← Paso anterior', index === 0), node('span', 'trace-count', 'Paso ' + (index + 1) + ' de ' + trace.steps.length),
      control('trace-next', 'Paso siguiente →', index === trace.steps.length - 1), control('trace-reset', 'Reiniciar', index === 0));
    const code = node('div', 'trace-source');
    code.append(listing, legend);
    box.append(code, state, note, controls);
    return box;
  }
  function evidence(t) { return academy.evidence(t,app.session()); }
  const courseIndex = {Python:0,JavaScript:2,SQL:3};
  const pythonDocs = {entorno:'interpreter',variables:'introduction',operadores:'introduction',condicionales:'controlflow'};
  function lessonLanguage(t) { return t.language || 'Python'; }
  function docsLink(t) {
    return t.docs ? {label:t.docs.label,url:t.docs.url} : {label:'Tutorial oficial de Python',url:'https://docs.python.org/es/3/tutorial/'+pythonDocs[t.id]+'.html'};
  }
  function home() {
    fromHome = false;
    window.RoadmapApp?.tutor?.setContext(null);
    const routes = academy.units.filter(u=>u.language===language);
    const u = routes[selected] || routes[0];
    const record = app.currentState();
    const unit = u && (phases[u.phase] || u);
    const weekText = u?.weeks.length ? (u.weeks.length===1?'Semana '+(u.weeks[0]+1):'Semanas '+(u.weeks[0]+1)+'–'+(u.weeks.at(-1)+1)):'Ritmo flexible';
    // Una unidad con lecciones aún en preparación (u.pending) nunca se presenta como completada.
    const unitTopics = u?.topics.map(id=>curriculum.topics.find(t=>t.id===id)) || [];
    const upcoming = unitTopics.filter(t=>!academy.complete(t,app.session(),record));
    const finished = unitTopics.length && !u.pending?.length && !upcoming.length &&
      (u.project ? academy.exerciseEvidence(u.project,app.session()) : record.quizPassed[u.phase] &&
        record.checks['p'+u.phase+'_project'] && (u.phase !== 7 || academy.isVerified('gestor-cima',app.session())));
    const lessonId = (academy.resume(upcoming,record.lessons) || unitTopics[0])?.id;
    const tags = ['Teoría','Visualización','Ejemplo','Lectura','Evaluación','Ejercicio','Taller','Resumen'];
    const saved = record.lessons[lessonId];
    const stages = practiceCatalog.activities;
    const stationProgress = saved ? {current:stages.indexOf(saved.lastActivity),visited:saved.visited.map(id=>stages.indexOf(id))} : null;
    const suggested = academy.resume(upcoming,record.lessons);
    root.innerHTML = studyUI.page({title:'Mapa de aprendizaje',subtitle:'Elige un lenguaje y sigue su ruta a tu ritmo.',
        objective:'Entra al mundo de tu lenguaje y avanza estación por estación: teoría, visualización, ejemplo, práctica y taller.'}) +
      languageSwitch()+
      (u ? '<div class="route-controls"><label for="map-unit">Unidad de '+language+'</label><select id="map-unit">'+routes.map((x,i)=>'<option value="'+i+'" '+(x===u?'selected':'')+'>'+esc(x.title || phases[x.phase].title)+'</option>').join('')+'</select></div>'+
      worldScene(unit,u.phase,tags,i=>lessonId?'slide-'+i:['guide-0','guide-2','guide-1','reading','quiz','exercise','project','summary'][i],
        weekText+(lessonId?' · '+curriculum.topics.find(t=>t.id===lessonId).short:' · Exploración guiada'),language,stationProgress)+
      '<div class="map-work">'+(unitTopics.length ? '<p class="session-note">'+(unitTopics.length-upcoming.length)+' de '+unitTopics.length+' lecciones completadas</p>' : '')+'<div class="trail">'+unitTopics.map(t=>{
        const {id}=t;
        const status=academy.complete(t,app.session(),record)?'✓ Completado':record.lessons[id]?'◐ En progreso':suggested===t?'★ Recomendado':'○ Por comenzar';
        return '<button class="trail-node" data-key="'+id+'"><span class="node-icon">'+esc(t.symbol)+'</span><span><small>'+status+'</small><strong>'+esc(t.short)+'</strong><span>Lección interactiva</span></span></button>';
      }).join('')+'</div>'+
      (u.topics.length ? (u.pending?.length ? '<p class="session-note unit-pending">◐ ' + u.topics.length + ' de ' + (u.topics.length + u.pending.length) +
        ' lecciones disponibles. En preparación: ' + esc(u.pending.join(', ')) + '.</p>' : '') :
       '<p class="session-note">○ Lecciones interactivas pendientes. Puedes explorar el objetivo y los desafíos de esta unidad.</p>')+
      '</div><aside class="unit-preview"><img src="assets/icons/repository.png" width="28" height="28" alt=""><h3>Proyecto de unidad</h3><p>'+esc(u.project ? practiceCatalog.exercises.get(u.project).title : unit.project)+'</p><div class="unit-actions">'+
      button('project',u.project && academy.exerciseEvidence(u.project,app.session())
        ? (academy.localPractice(language) ? '✓ Salidas registradas' : '✓ Casos superados')
        : record.checks['p'+u.phase+'_project'] && !u.project ? '✓ Entrega declarada' : 'Abrir proyecto →')+
      (phases[u.phase] ? button('quiz',record.quizScores[u.phase]!==undefined?'Evaluación · '+record.quizScores[u.phase]+'/3':'Evaluar esta unidad')+button('materials','Explorar temario') : button('ref-'+language,'Biblioteca · '+language))+'</div>'+(finished?'<p class="unit-complete">✓ Unidad completada</p>':'')+'</aside>':
      resourceWorld(language,app.languages.find(l=>l[0].startsWith(language))));
    bindLanguageSwitch();
    const select=root.querySelector('#map-unit');
    if(select) select.onchange=()=>{selected=Number(select.value); home();root.querySelector('#map-unit').focus();};
    root.onclick = event => {
      const key = event.target.closest('[data-key]')?.dataset.key;
      if (!key) return;
      if(key.startsWith('lang-')){language=key.slice(5);selected=0;home();root.querySelector('.lang-trigger').focus();return;}
      if(key.startsWith('guide-') || ['reading','exercise','summary'].includes(key)){
        app.nav.remember('course',key);
        preview(unit,u,key.startsWith('guide-')?Number(key.slice(6)):key);
        return;
      }
      if(['materials','project','quiz'].includes(key)){
        app.nav.remember('course',key);
        if(key==='project' && u.project) {
          const project = practiceCatalog.exercises.get(u.project);
          const topic = curriculum.topics.find(t=>t.id===project.topic);
          openChallenge(project,topic,()=>{app.nav.enter('roadmap',root);home();app.nav.restore('course',root);});
        } else if(key==='materials') preview(unit,u);
        else renderUnitWork(root,app,unit,key,()=>{home();app.nav.restore('course',root);},openChallenge);
        return;
      }
      if(key.startsWith('slide-')){
        const t=curriculum.topics.find(t=>t.id===lessonId);
        app.nav.remember('course',key);app.session().lesson(t.id).step=Number(key.slice(6));open(t);return;
      }
      if (key.startsWith('ref-')) { app.openReferences(key.slice(4)); return; }
      const topic = curriculum.topics.find(t => t.id === key);
      if (topic) { app.nav.remember('course',key); open(topic); }
    };
  }
  /* Selector desplegable: muestra el lenguaje actual con su logo y, al pulsarlo, todas las rutas. */
  function languageSwitch() {
    const option = l => {
      const units = academy.units.filter(u => u.language === l);
      const lessons = units.flatMap(u => u.topics).length;
      const note = lessons ? lessons + ' lecciones interactivas' : units.length ? 'Mapa de unidad · lecciones en preparación' : 'Recursos y temario';
      return '<button type="button" role="menuitemradio" class="lang-option" aria-checked="' + (l === language) + '" data-key="lang-' + l + '"><span class="lang-logo">' + languageMark(l) +
        '</span><span><strong>' + l + '</strong><small>' + note + '</small></span>' + (l === language ? '<span class="tick" aria-hidden="true">✓</span>' : '') + '</button>';
    };
    const later = l => '<button type="button" role="menuitemradio" class="lang-option" aria-checked="false" disabled aria-describedby="langLater"><span class="lang-logo">' + languageMark(l) +
      '</span><span><strong>' + l + '</strong><small>Próximamente</small></span></button>';
    return '<div class="lang-switch"><button type="button" class="lang-trigger" aria-haspopup="menu" aria-expanded="false" aria-controls="langMenu">' +
      '<span class="lang-logo">' + languageMark(language) + '</span><span><small>Lenguaje</small><strong>' + language + '</strong></span>' +
      '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' +
      '<div class="lang-menu" id="langMenu" role="menu" aria-label="Elegir lenguaje" hidden>' + academy.languages.map(option).join('') + ['Java','C++'].map(later).join('') +
      '<p id="langLater" hidden>Java y C++ se añadirán cuando tengan lecciones y ejecución propias.</p></div></div>';
  }
  function bindLanguageSwitch() {
    const trigger = root.querySelector('.lang-trigger'), menu = root.querySelector('.lang-menu');
    if (!trigger) return;
    const items = () => [...menu.querySelectorAll('.lang-option:not(:disabled)')];
    function toggle(open, focusItem = false) {
      menu.hidden = !open;
      trigger.setAttribute('aria-expanded', String(open));
      if (open && focusItem) (menu.querySelector('[aria-checked=true]') || items()[0]).focus();
      if (open) document.addEventListener('click', outside, true);
      else document.removeEventListener('click', outside, true);
    }
    function outside(e) {
      if (!menu.isConnected) { document.removeEventListener('click', outside, true); return; }
      if (!e.target.closest('.lang-switch')) toggle(false);
    }
    trigger.addEventListener('click', () => toggle(menu.hidden, true));
    menu.addEventListener('keydown', e => {
      const list = items(), i = list.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); toggle(false); trigger.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
    });
    trigger.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); toggle(true, true); } });
  }
  function setLanguage(lang) {
    if (!academy.languages.includes(lang)) return;
    language = lang; selected = 0; home();
  }
  function preview(unit,u,index=0) {
    const exercisesByPhase = [[0],[1,2,3,4,5,6,9],[7,8,10,11,12,13,14,15],[16,17,19,20],[18],[23],[21,22,24],exercises.map((_,i)=>i).slice(25)];
    const sample=unitExamples[u.phase];
    const workshops=exercisesByPhase[u.phase].map(i=>({
      label:'Taller de práctica',heading:exercises[i][0],text:exercises[i][1],key:'e'+i
    }));
    const slides=[
      {label:'Objetivo',heading:unit.title,text:unit.objective},
      {label:'Ejemplo',heading:sample.ask,code:sample.code},
      {label:'Visualización',heading:'Sigue la transformación',diagram:sample.trace,text:sample.note},
      ...unit.topics.map((text,i)=>({label:'Concepto',heading:'Qué investigar',text,key:'p'+unit.id+'_t'+i})),
      ...unit.practice.map(text=>({label:'Actividad guiada',heading:'Llévalo a la práctica',text})),
      ...workshops,
      ...u.weeks.map(i=>({label:'Semana '+(i+1),heading:weeks[i][0],text:weeks[i][1],key:'w'+i})),
      ...unit.criteria.map((text,i)=>({label:'Autoevaluación',heading:'Explica cómo lo demostrarías',text,key:'p'+unit.id+'_c'+i})),
      {label:'Proyecto',heading:'Integra lo aprendido',text:unit.project},
      {label:'Lectura',heading:worldReadings[u.phase].title,text:worldReadings[u.phase].activity,source:worldReadings[u.phase].source},
      {label:'Resumen',heading:unit.title,text:sample.note+' '+unit.objective}
    ];
    if(index==='reading')index=slides.length-2;
    if(index==='summary')index=slides.length-1;
    if(index==='exercise')index=slides.findIndex(s=>s.label==='Actividad guiada');
    const slide=slides[index];
    const checked=slide.key && app.currentState().checks[slide.key];
    root.innerHTML=title(unit.title,'Exploración guiada · '+(index+1)+' de '+slides.length)+
      '<article class="lesson-sheet tone-operadores"><div class="kicker">'+esc(slide.label)+'</div><h2>'+esc(slide.heading)+'</h2>'+
      (slide.code?code(slide.code):'')+
      (slide.diagram?diagram({diagram:slide.diagram,diagramText:slide.text},false):slide.text?'<p>'+esc(slide.text)+'</p>':'')+
      (slide.source?'<p class="session-note">Referencia · '+esc(slide.source)+'</p>':'')+
      (slide.key?button('register',checked?'✓ Actividad declarada':'Registrar mi actividad'):'')+'</article><div class="studio-actions">'+
      (index<slides.length-1?button('next','Siguiente →',true):button('quiz','Ir a la evaluación →',true))+
      (index?button('prev','Anterior'):'')+button('exit','Volver al mapa')+'</div>';
    const exit=()=>{home();app.nav.restore('course',root);};
    root.onclick=e=>{
      const key=e.target.closest('[data-key]')?.dataset.key;
      if(key==='exit')exit();
      if(key==='quiz')renderUnitWork(root,app,unit,'quiz',exit);
      if(key==='register' && slide.key && !checked){
        app.currentState().checks[slide.key]=true;app.saveState(false);
        preview(unit,u,index);root.querySelector('[data-key=register]').focus({preventScroll:true});
      }
      if(key==='next'||key==='prev'){
        const direction=key==='next'?1:-1;
        preview(unit,u,index+direction);app.nav.enter('roadmap',root,direction);
      }
    };
  }
  function open(t, viaHome = false) {
    if (viaHome) fromHome = true;
    const unit = academy.unitFor(t.id);
    language = unit.language;
    selected = academy.units.filter(item=>item.language===language).indexOf(unit);

    app.session().remember(t);
    app.refreshHome();
    render(t);
    app.nav.enter('roadmap',root);
  }
  function mountTaskDemo(sheet) {
    const panel = node('details','reveal');
    const heading = node('summary', '', 'Probar el formulario');
    const form = node('form','collection-search');
    const label = node('label','field-label','Título de la tarea');
    label.htmlFor = 'demo-task-title';
    const input = node('input');
    input.id = label.htmlFor;
    input.setAttribute('aria-describedby','demo-task-status');
    const submit = node('button','btn','Añadir tarea');
    const undo = node('button','btn','Reiniciar demostración');
    undo.type = 'button';
    const status = node('p','session-note');
    status.id = 'demo-task-status';
    status.setAttribute('role','status');
    const list = node('ul');
    const actions = [];
    function renderTasks() {
      list.replaceChildren();
      for (const task of academyContent.taskList(actions)) {
        const item = node('li');
        const control = node('button','btn',task.hecha ? '✓ '+task.titulo : 'Cerrar '+task.titulo);
        control.type = 'button';
        control.setAttribute('aria-pressed',String(task.hecha));
        control.onclick = () => {
          actions.push(['CIERRA',task.titulo]);
          renderTasks();
          [...list.querySelectorAll('button')].find(b=>b.textContent === '✓ '+task.titulo)?.focus();
          status.textContent = 'Tarea cerrada.';
        };
        item.append(control);
        list.append(item);
      }
    }
    form.onsubmit = e => {
      e.preventDefault();
      const title = input.value.trim();
      const invalid = !title || title.length > 20 || academyContent.taskList(actions).some(task=>task.titulo===title);
      input.setAttribute('aria-invalid',String(invalid));
      if (invalid) {
        status.textContent = !title || title.length > 20 ? 'Escribe entre 1 y 20 caracteres.' : 'Ya existe una tarea con ese título.';
        input.focus();
        return;
      }
      actions.push(['ALTA',title]);
      input.value = '';
      status.textContent = 'Tarea añadida.';
      renderTasks();
      input.focus();
    };
    undo.onclick = () => {
      actions.length = 0;
      form.reset();
      input.removeAttribute('aria-invalid');
      renderTasks();
      status.textContent = 'Demostración reiniciada.';
      input.focus();
    };
    form.append(label,input,submit,undo,status);
    panel.append(heading,form,list);
    sheet.append(panel);
  }
  function render(t) {
    // El tutor con IA recibe la lección abierta como contexto (solo su id; el servidor toma el contenido de su catálogo).
    window.RoadmapApp?.tutor?.setContext({kind:'lesson', view:'roadmap', lessonId:t.id, title:t.short});
    const record = app.session().lesson(t.id);
    const step = record.step;
    const unit = academy.unitFor(t.id);
    const task = challenge(t);
    const proof = evidence(t);
    const book = t.book && app.books.find(b => b[0].startsWith(t.book));
    const docs = docsLink(t);
    const readingTitle = t.source?.title || book?.[0] || (t.chapter ? t.book : docs.label);
    const readingUrl = t.source?.url || t.chapter || book?.[2] || docs.url;
    const external = academy.localPractice(lessonLanguage(t));
    const challengeLabel = external ? 'Salidas de ejecución local registradas' : lessonLanguage(t) === 'SQL'
      ? 'Reto con casos en el servidor' : 'Reto formativo en el navegador';
    const content = [
      () => '<h2>' + esc(t.title) + '</h2><p class="reading">' + esc(t.concept) + '</p><div class="objective-strip"><strong>Al terminar</strong><p>' + esc(t.objective) + '</p></div>' +
        (t.requires ? '<details class="reveal"><summary>Qué conviene saber antes</summary><p>'+esc(t.requires)+'</p></details>' : ''),
      () => typeof lessonTraces !== 'undefined' && lessonTraces[t.id] ? '<h2>Sigue la ejecución paso a paso</h2><p class="trace-hint">' + esc(t.diagramText) + '</p><div class="trace-slot"></div>'
        : '<h2>Sigue los valores</h2>' + diagram(t,Boolean(record.alt)) + button('switch',record.alt ? 'Ver primer ejemplo' : 'Cambiar ejemplo'),
      () => '<h2>Lee el código</h2>' + code(t.code) + '<details class="reveal"><summary>Ver salida explicada</summary>' + code(t.output) + '<p>' + esc(t.explanation) + '</p></details>',
      () => '<h2>Conecta con la lectura</h2><div class="reference-tile"><span class="book-icon" aria-hidden="true">Aa</span><div><strong>' + esc(readingTitle) + '</strong>' +
        (t.source ? '<small class="reference-credit">' + esc(t.source.author + ' · ' + t.source.license) + '</small>' : '') +
        '<p>' + esc(t.reading) + '</p><a href="' + esc(readingUrl) + '" target="_blank" rel="noopener">' + (t.source ? 'Abrir cuaderno ↗' : 'Consultar referencia ↗') + '</a></div></div>',
      () => '<h2>' + esc(t.question) + '</h2>' + choices('lesson-option-',t.options,record.choice,'Elige una respuesta') + button('grade','Comprobar respuesta',true),
      () => '<h2>Predice la salida</h2><p>' + esc(t.practice) + '</p>' + code(t.practiceCode) + '<label class="field-label" for="prediction">Tu predicción</label><textarea id="prediction" rows="2" spellcheck="false"></textarea>' + button('predict','Comprobar predicción',true),
      () => '<h2>' + esc(task.title) + '</h2><p>' + esc(task.task) + '</p><p class="session-note">' + (lessonLanguage(t) === 'SQL' ? 'Escribe tu consulta' : 'Escribe tu programa') + (external ? ' y compara las salidas de tu compilador en el Laboratorio.' : ' y usa «Probar casos» en el Laboratorio.') + '</p>' + button('challenge','Resolver en Laboratorio →',true),
      () => '<h2>Lo que aprendiste</h2><p class="reading">' + esc(t.takeaway) + '</p><div class="proof-list">' + ['Pregunta de comprensión','Predicción de salida',challengeLabel,'Lectura declarada'].map((label,i) => '<p><span>' + label + '</span><strong>' + ((i===3?academy.readings.has(t.id):proof[i]) ? '✓ Comprobada' : 'Pendiente') + '</strong></p>').join('') + '</div>'
    ];
    root.innerHTML = '<div class="detail-heading">' + button('exit','← Volver') + '<span>' + esc(unit.language + ' / ' + worlds[unit.phase][0]) + '</span></div><header class="reader-head"><h1>' + esc(t.short) + '</h1><p>Actividad ' + (step+1) + ' de ' + steps.length + ' · ' + steps[step] + '</p><progress aria-label="Posición en la lección" max="8" value="' + (step+1) + '"></progress></header>' +
      '<article class="lesson-sheet tone-' + t.id + '">' + content[step]() + '<p class="response" role="status"></p></article><div class="studio-actions">' +
      button('next',step === 7 ? 'Volver a los temas' : 'Siguiente →',step < 4 || step === 7) + (step ? button('prev','← Anterior') : '') + '<small>' + proof.filter(Boolean).length + '/3 actividades comprobadas</small></div>';
    if (step === 1 && t.demonstration) {
      const sheet = root.querySelector('.lesson-sheet');
      sheet.append(node('p','session-note',t.demonstration));
      if (['js-dom','js-eventos','js-formularios','js-proyecto'].includes(t.id)) mountTaskDemo(sheet);
    }
    if (step === 1 && (unit.phase === 4 || unit.phase === 7 || academyExpansion.topics.includes(t) && !external)) {
      const actions = node('div', 'studio-actions');
      const run = node('button', 'btn', 'Ejecutar este escenario');
      run.type = 'button';
      const result = node('output', 'response');
      result.setAttribute('aria-live', 'polite');
      run.onclick = async () => {
        run.disabled = true;
        result.textContent = 'Ejecutando en '+unit.language+'…';
        try {
          const runner = runtimes[languageIds[unit.language]].runner;
          const execution = await runner.run(record.alt ? (t.alternateCode || t.practiceCode) : t.code, '', () => {});
          result.textContent = execution.error || 'Salida observada: ' + execution.output.trimEnd();
        } catch {
          result.textContent = 'El ejecutor no está disponible. Puedes comparar ambos escenarios y volver a intentarlo.';
        } finally { run.disabled = false; }
      };
      actions.append(run, result);
      root.querySelector('.lesson-sheet').append(actions);
    }
    const slot = root.querySelector('.trace-slot');
    if (slot) slot.replaceWith(traceView(t));
    if (step === 5 && (t.id !== 'entorno')) {
      const practice = problems.filter(p => p.topic === t.id && p.id !== t.challenge);
      const list = document.createElement('details');
      list.className = 'reveal';
      list.innerHTML = '<summary>Ejercicios de este tema</summary><div class="practice-links">' + practice.map(p =>
        button('practice-'+p.id,p.level + ' · ' + p.title)).join('') + '</div>';
      root.querySelector('.lesson-sheet').append(list);
      const linked = practiceCatalog.external.filter(p => practiceCatalog.matchesTopic(p,t.id));
      if (linked.length) {
      const section = document.createElement('section');
      section.className = 'lesson-external';
      section.innerHTML = '<div class="kicker">Práctica externa</div><h3>LeetCode</h3>' +
        linked.slice(0,2).map(p => button('external-'+p.id,p.title+' →')).join('') +
        button('all-external','Ver las '+linked.length+' actividades relacionadas');
      root.querySelector('.lesson-sheet').append(section);
      }
    }
    if (step === 3) {
      const note=worldReadings[unit.phase] || {title:'Lectura de la ruta', activity:t.reading, source:t.docs.label};
      const activity=document.createElement('details');
      activity.className='reveal';
      activity.innerHTML='<summary>'+esc(note.title)+'</summary><p>'+esc(note.activity)+'</p><small>Referencia · '+esc(note.source)+'</small>';
      root.querySelector('.reference-tile').after(activity);
      const mark=document.createElement('button'); mark.className='btn'; mark.textContent=academy.readings.has(t.id)?'✓ Lectura registrada':'Registrar lectura';
      mark.onclick=()=>{academy.readings.add(t.id);mark.textContent='✓ Lectura registrada';app.refreshHome();};root.querySelector('.reference-tile').after(mark);
      const depth = depthSection(t);
      if (depth) mark.after(depth);
      const extra = document.createElement('details');
      extra.className = 'reveal';
      const course = app.skillshare[courseIndex[lessonLanguage(t)]];
      extra.innerHTML = '<summary>Documentación, curso y otras referencias</summary><p><a href="'+esc(docs.url)+'" target="_blank" rel="noopener">'+esc(docs.label)+' ↗</a></p>' +
        (course ? '<p><a href="'+esc(course[4])+'" target="_blank" rel="noopener">'+esc(course[0])+' · '+esc(course[1])+' ↗</a></p>' : '') +
        (lessonLanguage(t) === 'SQL' ? '' : '<p>Consulta los fundamentos y compara cómo se expresa este concepto en '+(lessonLanguage(t) === 'Python' ? 'JavaScript' : 'Python')+'. <a href="'+practiceCatalog.owner.resources[0]+'" target="_blank" rel="noopener">Compile N Run ↗</a></p>' +
        '<p>Después de resolver tu ejercicio, compara las decisiones de recorrido y las condiciones de parada en Python y JavaScript. <a href="'+practiceCatalog.owner.resources[1]+'" target="_blank" rel="noopener">LeetCode Exercises · MaycolMD ↗</a></p>');
      root.querySelector('.lesson-sheet').append(extra);
    }
    const field = root.querySelector('#prediction');
    if (field) {
      field.value = record.prediction;
      field.oninput = () => { record.prediction = field.value; record.predictionOK = record.predictionOK && field.value.trim()===t.expected; app.session().remember(t); report(root,''); };
    }
    if (step === 4 && record.quizOK && record.choice === t.answer) report(root,'✓ Comprensión comprobada. ' + t.why);
    if (step === 5 && record.predictionOK && record.prediction.trim() === t.expected) report(root,'✓ Predicción comprobada. ' + t.practiceWhy);
    root.onchange = event => {
      if (event.target.name === 'lesson-option-') { record.choice = Number(event.target.value); record.quizOK = record.quizOK && record.choice===t.answer; app.session().remember(t); report(root,''); }
    };
    root.onclick = event => {
      const key = event.target.closest('[data-key]')?.dataset.key;
      if (!key) return;
      if (key === 'exit' || (key === 'next' && step === 7)) {
        const banner = fromHome && key === 'exit';
        home();
        if (banner) { app.showView('inicio'); document.getElementById('nextButton').focus({preventScroll:true}); }
        else { app.nav.restore('course',root); }
      } else if (key === 'prev' || key === 'next') {
        record.step += key === 'next' ? 1 : -1;
        app.session().remember(t);
        render(t); app.nav.enter('roadmap',root,key === 'next' ? 1 : -1);
      } else if (key === 'switch') {
        record.alt = !record.alt; render(t); root.querySelector('[data-key=switch]').focus({preventScroll:true});
      } else if (key.startsWith('trace-')) {
        const total = lessonTraces[t.id].steps.length;
        const current = traceSteps.get(t.id) ?? 0;
        traceSteps.set(t.id, key === 'trace-reset' ? 0 : Math.max(0, Math.min(total - 1, current + (key === 'trace-next' ? 1 : -1))));
        root.querySelector('.trace').replaceWith(traceView(t));
        const again = root.querySelector('[data-key=' + key + ']');
        (again && !again.disabled ? again : root.querySelector('.trace-controls button:not(:disabled)'))?.focus({preventScroll:true});
      } else if (key === 'all-external') app.practiceTopic(t.id);
      else if (key === 'challenge' || key.startsWith('practice-') || key.startsWith('external-')) {
        app.nav.remember('lesson-lab',key);
        openChallenge(key === 'challenge' ? task : practiceCatalog.exercises.get(key.slice(9)),t);
      }
      else if (key === 'grade' || key === 'predict') {
        const ok = app.session().checkLesson(t,key);
        if (ok) {
          render(t);
          root.querySelector('[data-key='+key+']').focus({preventScroll:true});
          app.refreshHome();
        } else {
          report(root,key === 'grade' ? 'Elige la opción que cumple todas las condiciones. Puedes revisar el ejemplo anterior.' : 'Traza cada línea en orden y comprueba los espacios y las mayúsculas de tu salida.');
        }
      }
    };
  }
  function openUnit(phase) {
    const unit=academy.units.find(u=>u.phase===phase);
    language=unit.language;
    selected=academy.units.filter(u=>u.language===language).indexOf(unit);
    home();
  }
  return {home, open, openUnit, evidence, setLanguage};
}
