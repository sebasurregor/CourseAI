function createLibrary(root, data) {
  const esc = escapeStudy;
  const categories = ['Libros','Plataformas','Clases','Rutas'];
  // Temas de las lecciones de Python (las rutas de JavaScript y SQL tienen sus propios recursos).
  const lessonTopics = curriculum.topics.filter(t => !t.language).map(t => t.short);
  const entries = [];
  function add(category,name,description,url,meta,lang,tags,extra) {
    entries.push({category,name,description,url,meta,lang,tags,extra});
  }
  const bookLanguages = ['Python','Python','Python','JavaScript','JavaScript','Multilenguaje','Multilenguaje','Multilenguaje','SQL'];
  const bookTags = [lessonTopics,lessonTopics,['Proyectos'],['Fundamentos','Web'],['Fundamentos','Web'],['Algoritmos'],['Ingeniería'],['Arquitectura'],['Bases de datos']];
  data.books.forEach(([name,desc,url,meta],i) => add('Libros',name,desc,url,meta,bookLanguages[i],bookTags[i]));
  const platformLang = ['Python','Multilenguaje','Python','Multilenguaje','Multilenguaje','Multilenguaje','Multilenguaje','SQL','Multilenguaje','JavaScript'];
  const platformTags = [lessonTopics,['Fundamentos'],['Condicionales'],['Web'],['Algoritmos'],['Algoritmos'],['Algoritmos'],['Bases de datos'],['Ingeniería'],['Web']];
  data.platforms.forEach(([name,desc,url,meta],i) => add('Plataformas',name,desc,url,meta,platformLang[i],platformTags[i]));
  add('Plataformas','Compile N Run','Consulta fundamentos de programación y conecta las comparaciones y expresiones con ejercicios en otros lenguajes.',practiceCatalog.owner.resources[0],'Repositorio de Compile-N-Run','Multilenguaje',lessonTopics);
  add('Plataformas','LeetCode Exercises','Después de tu intento, contrasta cómo Python y JavaScript representan valores y toman decisiones.',practiceCatalog.owner.resources[1],'Repositorio de MaycolMD','Multilenguaje',['Algoritmos','Condicionales']);
  const classLanguages = ['Python','Python','JavaScript','SQL','Multilenguaje','Multilenguaje','Multilenguaje'];
  const classTags = [lessonTopics,['Proyectos'],['Fundamentos','Web'],['Bases de datos'],['Estudio'],['Estudio'],['Estudio']];
  data.skillshare.forEach(([name,author,meta,desc,url],i) => add('Clases',name,desc,url,author + ' · ' + meta,classLanguages[i],classTags[i]));
  data.languages.forEach(([name,desc,url,practice]) => add('Rutas',name,desc,url,'Ruta de consulta',name.split(' ')[0],['Fundamentos'],practice));
  data.specializations.forEach(([name,desc,url]) => add('Rutas',name,desc,url,'Especialización','Multilenguaje',['Especialización']));
  const filters = {category:'Libros',lang:'',topic:''};
  /* La portada es decorativa (aria-hidden) y el título completo está al lado: muestra sus iniciales,
     que siempre caben, en lugar de partir el título a mitad de palabra. */
  function monogram(title) {
    const words = title.split(/[,:(—]/)[0].trim().split(/\s+/).filter((w, i) => !(i === 0 && /^(The|A|An|El|La|Los|Las)$/.test(w)));
    const marks = words.filter(w => /^[\p{Lu}\d]/u.test(w)).map(w => /^\d/.test(w) ? w : w[0]);
    const word = words[0] || title;
    return (marks.length > 1 ? marks.join('') : word[0].toUpperCase() + word.slice(1, 2)).slice(0, 4);
  }
  const coverLabel = lang => lang === 'Multilenguaje' ? 'Varios' : lang;
  function select(id,label,options) {
    return '<div><label for="lib-' + id + '">' + label + '</label><select id="lib-' + id + '" data-field="' + id + '"><option value="">Todas las opciones</option>' +
      options.map(s => '<option' + (filters[id] === s ? ' selected' : '') + '>' + esc(s) + '</option>').join('') + '</select></div>';
  }
  function catalog() {
    const visible = entries.filter(e => (!filters.category || e.category === filters.category) &&
      (!filters.lang || e.lang === filters.lang) && (!filters.topic || e.tags.includes(filters.topic)));
    root.querySelector('.catalog-count').textContent = visible.length + (visible.length === 1 ? ' recurso' : ' recursos');
    root.querySelector('.library-grid').innerHTML = visible.map(e => {
      const [work, author] = e.name.split(' — ');
      const link = '<a href="' + esc(e.url) + '" target="_blank" rel="noopener">Consultar recurso ↗</a>';
      const extra = e.extra ? ' · <a href="' + esc(e.extra) + '" target="_blank" rel="noopener">Ejercicios ↗</a>' : '';
      return '<article class="library-card"><div class="book-cover cover-' + (entries.indexOf(e)%4) + '" aria-hidden="true"><small>' + esc(coverLabel(e.lang)) + '</small><b data-size="' + monogram(work).length + '">' +
        esc(monogram(work)) + '</b><span></span></div><div class="book-info"><div class="kicker">' + esc(e.category + ' · ' + e.lang) + '</div><h2>' + esc(work) +
        '</h2>' + (author ? '<p>' + esc(author) + '</p>' : '') + '<details class="reveal"><summary>Sobre este recurso</summary><p>' + esc(e.description) + '</p><small>' + esc(e.meta) +
        '</small>'+ (e.category==='Clases'?'<button class="btn" data-course="'+entries.indexOf(e)+'" aria-pressed="'+academy.courses.has(e.url)+'">'+(academy.courses.has(e.url)?'✓ Curso terminado':'Registrar curso terminado')+'</button>':'')+'</details>' + link + extra + '</div></article>';
    }).join('') || '<p class="empty">Prueba otro tema o restablece los filtros para recuperar el catálogo.</p>';
  }
  function render() {
    root.innerHTML = studyUI.page({title:'Biblioteca',subtitle:'Lecturas y fuentes de práctica organizadas por lenguaje y tema.',objective:'Encuentra la lectura adecuada para el tema que estás estudiando y regístrala cuando la termines.'}) +
      '<div class="catalog-filters">' + select('category','Categoría',categories) + select('lang','Lenguaje',[...new Set(entries.map(e => e.lang))]) +
      select('topic','Tema',[...new Set(entries.flatMap(e => e.tags))]) + studyUI.button('clear','Restablecer filtros') + '</div>' +
      '<p class="catalog-count" role="status"></p><div class="library-grid"></div>';
    root.onchange = e => { if (e.target.dataset.field) { filters[e.target.dataset.field] = e.target.value; catalog(); } };
    root.onclick = e => {
      const courseButton=e.target.closest('button[data-course]');
      if(courseButton) {
        const resource=entries[Number(courseButton.dataset.course)];
        if(resource?.category!=='Clases')return;
        if(academy.courses.has(resource.url))academy.courses.delete(resource.url);
        else academy.courses.add(resource.url);
        catalog();root.querySelector('[data-course="'+courseButton.dataset.course+'"]').focus();
        data.refreshHome();
        return;
      }
      if (e.target.closest('[data-key=clear]')) {
        Object.assign(filters,{category:'',lang:'',topic:''}); render(); root.querySelector('[data-key=clear]').focus();
      }
    };
    catalog();
  }
  function forLanguage(lang) {
    Object.assign(filters,{category:'',lang,topic:''});
    render();
    data.nav.enter('recursos',root);
  }
  return {render,forLanguage};
}
