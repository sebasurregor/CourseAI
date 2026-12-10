/* Taller en tres etapas: Enunciado → Programación (editor + terminal unidos) → Evaluación.
   Los resultados solo aparecen después de una ejecución real en el entorno aislado. */
const bulbIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6m-5 3h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/></svg>';
/* Pistas graduales: cada bombilla se desbloquea al abrir la anterior. */
function hintCards(hints, prefix) {
  return '<div class="hints" data-hints="' + prefix + '">' + hints.map((hint, i) =>
    '<details class="hint-card' + (i ? ' locked' : '') + '" data-hint="' + i + '"><summary' + (i ? ' aria-disabled="true"' : '') + '><span class="bulb">' + bulbIcon + '</span>Pista ' + (i + 1) +
    '<small>' + (i ? 'Abre la pista ' + i + ' primero' : 'Pulsa la bombilla') + '</small></summary><p>' + escapeStudy(hint) + '</p></details>').join('') + '</div>';
}
function bindHints(root) {
  root.querySelectorAll('.hints').forEach(group => {
    group.addEventListener('click', e => {
      const card = e.target.closest('.hint-card');
      if (card && card.classList.contains('locked') && e.target.closest('summary')) e.preventDefault();
    });
    group.addEventListener('toggle', e => {
      const card = e.target;
      if (!card.open) return;
      const next = card.nextElementSibling;
      if (next?.classList.contains('locked')) {
        next.classList.remove('locked');
        next.querySelector('summary').removeAttribute('aria-disabled');
        next.querySelector('small').textContent = 'Pulsa la bombilla';
      }
      card.querySelector('small').textContent = 'Pista abierta';
      // Las mismas pistas aparecen en Enunciado y en Programación: se mantienen sincronizadas.
      root.querySelectorAll('.hint-card[data-hint="' + card.dataset.hint + '"]').forEach(other => {
        if (other !== card && !other.open) other.open = true;
      });
    }, true);
  });
}
function createLaboratory(root, app, returnToLesson) {
  const {title,button,code,report} = studyUI;
  const esc = escapeStudy;
  const browser = createLabBrowser(root,app,open);
  // Fuera de un ejercicio el tutor con IA deja de usarlo como contexto.
  const home = () => { window.RoadmapApp?.tutor?.setContext(null); browser.home(); };
  const forTopic = id => { window.RoadmapApp?.tutor?.setContext(null); browser.forTopic(id); };
  const languages = {python:'Python',javascript:'JavaScript',sql:'SQL',go:'Go',rust:'Rust'};
  const extensions = {python:'py',javascript:'js',sql:'sql',go:'go',rust:'rs'};
  function selectOptions(values,current) {
    return Object.entries(values).map(([key,name]) => '<option value="'+esc(key)+'"'+(current===key?' selected':'')+'>'+esc(name)+'</option>').join('');
  }
  function open(p, language) {
    const storedLanguages = Object.keys(app.currentState().drafts[p.id] || {});
    const supported = practiceCatalog.languagesFor(p);
    let lang = [language, ...storedLanguages].find(l => supported.includes(l)) || supported[0];
    const data = lang === 'sql';
    let entry = app.session().draft(p,lang);
    const topic = curriculum.topics.find(t => t.id === p.topic);
    const source = p.source && practiceCatalog.sources[p.source];
    const runtime = !source && Object.hasOwn(runtimes,lang) && location.protocol.startsWith('http');
    const sourceInfo = source ? '<div class="source-links"><a href="'+esc(source.url)+'" target="_blank" rel="noopener">Problema original ↗</a><a href="'+esc(p.playlist)+'" target="_blank" rel="noopener">Playlist · '+esc(p.category)+' ↗</a></div>'+
      (p.variant ? '<p class="objective-strip">'+esc(p.variant)+'</p>':'')+'<h3>Antes de comenzar</h3><p>'+esc(p.prerequisites)+'</p>' :
      '<h3>Restricciones</h3><p>'+esc(p.constraints)+'</p>'+(p.command?'<p>'+esc(p.command)+'</p>':'');
    const competency='<details class="reveal"><summary>Unidad y competencias</summary><p>Unidad de '+(p.language && p.language !== 'Python' ? esc(p.language) : 'fundamentos')+' · '+esc(topic.short)+'</p><p>'+esc(topic.objective)+'</p><p>Requisitos: '+esc(source?p.prerequisites:(topic.requires ?? {variables:'entrada y salida de texto',operadores:'variables y tipos',condicionales:'comparación de valores y operadores'}[p.topic] ?? 'las lecciones anteriores de la ruta'))+'</p></details>';
    const example = '<div class="io"><div><small>'+(source?'Argumentos (JSON)':data?'Datos de prueba':'Entrada')+'</small>' + code(p.cases[0][0]) + '</div><div><small>Salida esperada</small>' + code(p.cases[0][1]) + '</div></div>';
    const steps=['Enunciado','Programación','Evaluación'];
    const flow='<nav class="work-steps" aria-label="Etapas del taller">'+steps.map((name,i)=>'<button data-stage="'+i+'"><b>'+String(i+1).padStart(2,'0')+'</b>'+name+'</button>').join('')+'</nav>';
    const fileIcon = '<svg class="file-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 7-5 5 5 5m8-10 5 5-5 5"/></svg>';
    root.innerHTML = '<div class="detail-heading">' + button('back','← Volver') + '<span>'+ (source?'LeetCode':'Original')+' / ' + esc(topic.short) + '</span></div>' +
      title(p.title,(source ? 'LeetCode '+p.difficulty+' · Taller '+p.level : 'Dificultad del taller · '+p.level) + ' · ' + p.cases.length + ' casos de prueba') +
      studyUI.goal(topic.objective) + flow +
      '<div class="work-flow">' +
      '<section data-pane="0" class="work-panel task-brief"><div class="kicker">'+esc(p.category || 'Problema')+'</div><h2>Enunciado</h2><p>' + esc(p.task) + '</p>'+sourceInfo+competency+
        '<h3>Ejemplo</h3>' + example + '<h3>¿Te atascas?</h3>' + hintCards(p.hints,'brief') + button('write','Abrir espacio de programación →',true)+'</section>'+
      '<section data-pane="1" class="ide-stage"><div class="ide-layout">' +
        '<aside class="ide-brief surface"><div class="kicker">Tu tarea</div><p>' + esc(p.task) + '</p>' + example + hintCards(p.hints,'ide') + '</aside>' +
        '<div class="ide" role="group" aria-label="Espacio de programación">' +
          '<div class="ide-tabs"><span class="ide-file">' + fileIcon + '<span class="file-name">solucion.' + extensions[lang] + '</span></span><span class="ide-lang" id="editor-lang">' + languages[lang] + '</span>' +
            (source ? '<label class="sr-only" for="draft-language">Lenguaje del borrador</label><select id="draft-language" class="ide-select">'+selectOptions(languages,lang)+'</select>' : '') +
            '<button type="button" class="ide-ghost" data-key="copy">Copiar</button></div>' +
          '<label class="sr-only" for="editor">Código de tu solución</label><textarea id="editor" spellcheck="false" autocapitalize="off"></textarea>' +
          '<div class="ide-run"></div>' +
        '</div></div>' +
        '<div class="studio-actions ide-next">' + button('evaluate','Ir a evaluación →') + '</div></section>' +
      '<section data-pane="2" class="work-panel evaluation-panel"><div class="kicker">Retroalimentación</div><h2>'+ (source?'Seguimiento del reto':'Evaluación del programa')+'</h2>'+
      (source?'<p>Registra tu práctica después de probar la solución en la plataforma original.</p><label for="practice-status">Mi estado declarado</label><select id="practice-status">'+selectOptions(practiceCatalog.statuses,app.session().status(p))+'</select>':
        '<p class="test-feedback" role="status"></p>'+(runtime?button('assess','Ejecutar los '+p.cases.length+' casos',true)+' <button class="btn" data-key="cancel-test" hidden>Detener</button><pre class="case-results" hidden></pre>':p.command?'<p>Ejecuta en tu equipo y registra la salida debajo.</p>':'<p>Abre la academia por HTTP local para comprobar el programa.</p>'))+
      '<div class="ai-review-box"><p>¿Quieres una segunda mirada? La IA local revisa tu borrador'+(runtime?' y el resultado de los casos':'')+', sin darte la solución.</p>'+button('ai-review','Revisar con IA')+'<div class="ai-review" aria-live="polite" hidden></div></div>'+
      (source?'':'<details class="reveal"><summary>Consultar solución explicada</summary>'+code(p.solution)+'<p>'+esc(p.reasoning)+'</p></details>')+
      (runtime ? '' : '<details class="reveal manual-case"><summary>Comparar una salida obtenida en mi equipo</summary><div class="case-work"><p>Alternativa cuando no puedes ejecutar aquí.'+(source?' Introduce la salida en formato JSON.':'')+'</p>'+
      '<label for="case-select">Caso de prueba</label><select id="case-select">' + p.cases.map((_,i) => '<option value="' + i + '">Caso ' + (i+1) + '</option>').join('') +
      '</select><div class="io"><div><small>'+(data?'Datos de prueba':'Entrada')+'</small><pre id="case-in"></pre></div><div><small>Salida esperada</small><pre id="case-out"></pre></div></div>' +
      '<label for="observed">Salida obtenida en tu equipo</label><textarea id="observed" rows="2" spellcheck="false"></textarea>' +
      button('compare','Comparar salida',true) + '<p class="response" role="status"></p><small id="case-progress"></small></div></details>') + '</section></div>';
    root.onchange = null;
    const editor = root.querySelector('#editor');
    let lastResult = null;
    window.RoadmapApp?.tutor?.setContext({kind:'exercise', view:'ejercicios', exerciseId:p.id, lessonId:p.topic, title:p.title, code:() => editor.value});
    const observed = root.querySelector('#observed');
    const select = root.querySelector('#case-select');
    editor.value = entry.code;
    const view = codeEditor.mount(editor, {language: lang});
    bindHints(root);
    let index = 0;
    const feedback=root.querySelector('.test-feedback');
    const testNote=()=>academy.isVerified(p.id,app.session())?'✓ Todos los casos superados con este borrador.':'Ejecuta los casos para evaluar el borrador actual.';
    if(feedback){feedback.textContent=testNote();const previous=root.querySelector('.case-results');if(previous)previous.hidden=true;}
    let currentStage=0;
    function stage(i,focus=true) {
      root.querySelectorAll('[data-pane]').forEach((el,j)=>{el.hidden=j!==i;});
      root.querySelectorAll('[data-stage]').forEach((el,j)=>{
        if(j===i)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
      });
      if(focus){
        const pane=root.querySelector('[data-pane="'+i+'"]');
        if(i!==currentStage && i!==1) summitMotion.enter(pane,i-currentStage);
        currentStage=i;
        root.querySelector('[data-stage="'+i+'"]').focus();
        root.querySelector('.work-steps').scrollIntoView({block:'nearest'});
        if(i===1) view.refresh();
      }
    }
    stage(0,false);
    function progress() {
      const target = root.querySelector('#case-progress');
      if (target) target.textContent = entry.matched.filter(Boolean).length + ' de ' + p.cases.length + ' salidas coinciden con los casos manuales.';
    }
    function showCase() {
      if (!select) return;
      root.querySelector('#case-in').textContent = p.cases[index][0];
      root.querySelector('#case-out').textContent = p.cases[index][1];
      observed.value = entry.outputs[index];
      report(root,entry.matched[index] ? '✓ Salida comprobada.' : '');
      progress();
    }
    if (source) {
      root.querySelector('#practice-status').onchange = e => app.session().setStatus(p,e.target.value);
      root.querySelector('#draft-language').onchange = e => {
        lang = e.target.value; entry = app.session().draft(p,lang);
        editor.value = entry.code; view.setLanguage(lang);
        root.querySelector('.file-name').textContent='solucion.'+extensions[lang]; root.querySelector('#editor-lang').textContent = languages[lang]; showCase();
      };
    }
    if (select) select.onchange = () => { index = Number(select.value); showCase(); };
    editor.addEventListener('input', () => {
      app.session().editCode(p,editor.value,lang);
      lastResult = null;
      if(feedback){feedback.textContent=testNote();const previous=root.querySelector('.case-results');if(previous)previous.hidden=true;}
      if (source) root.querySelector('#practice-status').value = app.session().status(p);
      progress(); app.refreshHome();
    });
    if (observed) observed.oninput = () => {
      app.session().setOutput(p,index,observed.value,lang); progress(); report(root,''); app.refreshHome();
    };
    const runPanel = root.querySelector('.ide-run');
    if (runtime) {
      mountConsole(runPanel,editor,p,code=>{academy.verified.set(p.id,code,lang);app.refreshHome();},
        (msg,output,running,result)=>{
          feedback.textContent=msg;
          if(result!==undefined)lastResult=result&&{...result,detail:String(output).slice(-3000)};
          const stop=root.querySelector('[data-key=cancel-test]');
          const results=root.querySelector('.case-results');
          if(stop)stop.hidden=!running;
          if(results){results.textContent=output;results.hidden=!output;}
        },lang);
    } else {
      runPanel.innerHTML = '<div class="ide-terminal"><div class="ide-term-head"><span>' + (p.command ? 'Práctica en tu equipo' : 'Terminal') + '</span></div><p class="ide-empty">' +
        (source ? 'Esta actividad se ejecuta en LeetCode. Escribe aquí tu borrador, pruébalo en la plataforma original y registra el resultado en Evaluación.' :
          p.command ? esc(p.command) + ' Después compara la salida en Evaluación.' :
          'Abre la academia mediante HTTP local para ejecutar '+languages[lang]+'. Tu borrador se guarda igualmente.') + '</p></div>';
    }
    showCase();
    root.onclick = async event => {
      const key = event.target.closest('[data-key]')?.dataset.key;
      const stepButton=event.target.closest('[data-stage]');
      if(stepButton)stage(Number(stepButton.dataset.stage));
      if(key==='write')stage(1);
      if(key==='evaluate')stage(2);
      if(key==='cancel-test')root.querySelector('[data-stop]')?.click();
      if(key==='assess') root.querySelector('[data-test]')?.click();
      if (key === 'back') {
        stopRuntimes();
        if (!returnToLesson()) { home(); app.nav.restore('lab',root); }
      } else if (key === 'compare') {
        const ok = app.session().compareCase(p,index,observed.value,lang);
        report(root,ok ? '✓ La salida coincide con la esperada.' : !editor.value.trim() || editor.value.trim() === practiceCatalog.starterFor(p,lang).trim()
          ? 'Completa el código inicial y ejecútalo en tu equipo antes de comparar.'
          : 'Revisa la entrada del caso, los espacios y las mayúsculas. Pega la salida completa y vuelve a comparar.');
        progress(); app.refreshHome();
      } else if (key === 'ai-review') {
        // Desde la revisión se vuelve al editor, se revisa de nuevo el código actual o se abre la actividad recomendada.
        window.RoadmapApp?.tutor?.review(root.querySelector('.ai-review'), {exerciseId:p.id, code:editor.value, results:lastResult, actions:{
          edit:()=>{stage(1);view.refresh();editor.focus({preventScroll:true});},
          current:()=>({code:editor.value, results:lastResult}),
          openLesson:id=>{stopRuntimes();app.openLesson?.(id);},
          openExercise:id=>{const next=practiceCatalog.exercises.get(id);if(next){stopRuntimes();open(next);}}
        }});
      } else if (key === 'copy') {
        try { await navigator.clipboard.writeText(editor.value); app.toast('Código copiado.'); }
        catch { editor.focus(); editor.select(); app.toast('Código seleccionado. Usa el comando Copiar de tu dispositivo.'); }
      }
    };
    app.nav.enter('ejercicios',root);
  }
  return {home,open,forTopic};
}
