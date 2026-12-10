function createLabBrowser(root,app,open) {
  const catalog = practiceCatalog;
  const esc = escapeStudy;
  const filters = {collection:'',topic:'',language:'',level:'',status:''};
  const names = {python:'Python',javascript:'JavaScript',sql:'SQL',go:'Go',rust:'Rust'};
  const states = {...catalog.statuses,verified:'Verificado con sus casos',manual:'Casos manuales completos'};
  const status=p=>!p.source && academy.isVerified(p.id,app.session())?'verified':app.session().status(p);
  const pageSize = 6;
  let page = 0;
  function field(id,label,choices) {
    return '<div><label for="lab-'+id+'">'+label+'</label><select id="lab-'+id+'" data-filter-field="'+id+'"><option value="">Todos</option>' +
      choices.map(([value,name]) => '<option value="'+esc(value)+'"'+(filters[id]===value?' selected':'')+'>'+esc(name)+'</option>').join('')+'</select></div>';
  }
  function home() {
    // Los temas de JavaScript y SQL llevan su lenguaje: «Funciones» existe en Python y en JavaScript.
    const topicChoices = [...curriculum.topics.map(t => [t.id,t.language ? t.short+' · '+t.language : t.short]),...catalog.owner.categories.map(c => [c.id,c.name])];
    root.innerHTML = studyUI.page({title:'Laboratorio',subtitle:'Elige una actividad, programa tu solución y compruébala con casos de prueba.',objective:'Resuelve un ejercicio en tres pasos: lee el enunciado, programa en el editor y ejecuta los casos de prueba.'}) +
      '<div class="lab-banner"><div><div class="kicker">Cuaderno de práctica</div><h2>Del enunciado al código</h2><p>'+catalog.original.length+' ejercicios originales · '+catalog.external.length+' actividades de LeetCode</p></div><div class="terminal-art" aria-hidden="true"><img width="32" height="32" alt="" src="assets/icons/console.png"><i></i><i></i><i></i></div></div>'+
      '<div class="catalog-filters lab-filters">'+field('collection','Colección',[['original','Originales'],['leetcode','LeetCode']])+
      field('topic','Tema',topicChoices)+field('language','Lenguaje',Object.entries(names))+
      field('level','Dificultad',[['Easy','Easy · LeetCode'],['Medium','Medium · LeetCode'],...['Inicial','Intermedio','Avanzado'].map(v=>[v,v+' · originales'])])+field('status','Estado',Object.entries(states))+
      '</div><p class="catalog-count" role="status"></p><div class="problem-list"></div><div class="studio-actions catalog-pages"></div>';
    draw();
    root.onchange = event => {
      const key = event.target.dataset.filterField;
      if (key) { filters[key] = event.target.value; page = 0; draw(); }
    };
    root.onclick = event => {
      const key = event.target.closest('[data-key]')?.dataset.key;
      if (key === 'forward' || key === 'previous') {
        page += key === 'forward' ? 1 : -1;
        draw();
        root.querySelector('.problem-row')?.focus();
      }
      if (key === 'clear-filters') { Object.keys(filters).forEach(k => {filters[k]='';}); page=0; home(); root.querySelector('select').focus(); }
      const problem = catalog.exercises.get(key);
      if (problem) { app.nav.remember('lab',key); open(problem,filters.language || undefined); }
    };
  }
  function draw() {
    const order=['Inicial','Intermedio','Avanzado'];
    const originals=[...catalog.original].sort((a,b)=>order.indexOf(a.level)-order.indexOf(b.level));
    const items = [...originals,...catalog.external].filter(p =>
      (!filters.collection || (p.source ? 'leetcode':'original') === filters.collection) &&
      (!filters.language || catalog.languagesFor(p).includes(filters.language)) &&
      (!filters.topic || catalog.matchesTopic(p,filters.topic)) &&
      (!filters.level || (p.difficulty ?? p.level)===filters.level) &&
      (!filters.status || status(p)===filters.status));
    const total = Math.ceil(items.length/pageSize);
    page = Math.max(0,Math.min(page,total-1));
    const start = page * pageSize;
    const visible = items.slice(start,start+pageSize);
    root.querySelector('.catalog-count').textContent = items.length ? (start+1)+'–'+(start+visible.length)+' de '+items.length+' actividades' : 'Sin coincidencias';
    root.querySelector('.problem-list').innerHTML = visible.map(p => {
      const topic = curriculum.topics.find(t=>t.id===p.topic);
      const origin = p.source ? 'LeetCode · '+p.category : 'Original · '+topic.short;
      return '<button class="problem-row tone-'+p.topic+'" data-key="'+p.id+'"><span class="problem-mark" aria-hidden="true">'+esc(topic.symbol)+'</span><span><strong>'+esc(p.title)+'</strong><small>'+
        esc(origin)+' · '+esc(p.difficulty ?? p.level)+'</small></span><span class="case-count">'+esc(states[status(p)])+'</span><span aria-hidden="true">→</span></button>';
    }).join('') || '<p>Prueba otro tema o lenguaje para encontrar actividades.</p>'+studyUI.button('clear-filters','Restablecer filtros');
    root.querySelector('.catalog-pages').innerHTML = (page+1<total?studyUI.button('forward','Siguiente página →'):'')+(page?studyUI.button('previous','← Página anterior'):'');
  }
  function forTopic(id) {
    Object.assign(filters,{collection:'leetcode',topic:id,language:'',level:'',status:''}); page=0; home(); app.nav.enter('ejercicios',root);
  }
  return {home,forTopic};
}
