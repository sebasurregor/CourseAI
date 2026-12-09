/* «Tu colección»: consulta el índice privado de libros de este equipo (server/library.mjs) desde la
   Biblioteca. Solo funciona con el servidor local; los títulos, capítulos y fragmentos se muestran con
   textContent y nunca se guardan ni se envían a otro sitio. Se monta solo en #myCollection. */
(() => {
  const panel = document.getElementById('myCollection');
  const body = document.getElementById('collectionPanel');
  if (!panel || !body) return;
  const OFFLINE = 'Tu colección se consulta con el servidor local en este mismo equipo: ejecuta npm start, abre http://localhost:8787 y, si aún no lo hiciste, npm run library:index.';
  let loaded = false;

  function node(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }
  function failure(error) {
    const offline = error?.status === 0 || (error?.status === 404 && !error?.data?.error);
    return offline ? OFFLINE : (error?.message || OFFLINE);
  }
  /* Los cuadernos (IPYNB) se citan por sección y con su licencia; los libros, por página. */
  const place = (formato, numero) => (formato === 'IPYNB' ? 'sección ' : 'pág. ') + numero;
  function hits(items) {
    const list = node('ul', 'depth-hits');
    for (const hit of items) {
      const row = node('li');
      row.append(node('strong', '', hit.titulo), node('span', 'depth-where', (hit.capitulo ? hit.capitulo + ' · ' : '') + place(hit.formato, hit.pagina) +
        (hit.licencia ? ' · ' + hit.licencia : '')), node('p', '', hit.fragmento));
      list.append(row);
    }
    return list;
  }

  function searchForm() {
    const form = node('form', 'collection-search');
    form.setAttribute('role', 'search');
    const label = node('label', 'field-label', 'Busca un concepto en tus libros');
    label.htmlFor = 'collectionQuery';
    const input = node('input');
    Object.assign(input, {id: 'collectionQuery', type: 'search', maxLength: 120, autocomplete: 'off', placeholder: 'Por ejemplo: floor division, LEFT JOIN, closures'});
    const submit = node('button', 'btn', 'Buscar');
    submit.type = 'submit';
    const row = node('div', 'collection-row');
    row.append(input, submit);
    const results = node('div', 'depth-results');
    results.setAttribute('role', 'status');
    results.setAttribute('aria-live', 'polite');
    form.append(label, row, results);
    form.onsubmit = async event => {
      event.preventDefault();
      const query = input.value.trim();
      if (!query) { results.replaceChildren(node('p', 'depth-note', 'Escribe una palabra o una frase corta.')); input.focus(); return; }
      submit.disabled = true;
      results.replaceChildren(node('p', 'depth-note', 'Buscando…'));
      try {
        const {items = []} = await accountApi.api.librarySearch(query);
        results.replaceChildren(items.length
          ? hits(items.slice(0, 8))
          : node('p', 'depth-note', 'No encontré páginas con esas palabras. Prueba en inglés o con menos palabras.'));
      } catch (error) {
        results.replaceChildren(node('p', 'depth-note', failure(error)));
      } finally {
        submit.disabled = false;
      }
    };
    return form;
  }

  function bookItem(book) {
    const item = node('details', 'collection-book');
    const summary = node('summary');
    const pages = book.estado === 'texto' ? book.paginas + (book.formato === 'IPYNB' ? ' secciones' : ' págs.') + (book.licencia ? ' · ' + book.licencia : '') : book.estado === 'escaneado' ? 'escaneado, sin texto buscable' : 'no se pudo leer';
    summary.append(node('strong', '', book.titulo), node('span', 'depth-where', (book.autor ? book.autor + ' · ' : '') + (book.formato ? book.formato + ' · ' : '') + pages));
    const chapters = node('div', 'collection-chapters');
    item.append(summary, chapters);
    item.addEventListener('toggle', async () => {
      if (!item.open || item.dataset.loaded) return;
      item.dataset.loaded = '1';
      chapters.replaceChildren(node('p', 'depth-note', 'Cargando capítulos…'));
      try {
        const detail = await accountApi.api.libraryBook(book.id);
        const top = (detail.capitulos || []).filter(chapter => chapter.nivel === 1).slice(0, 60);
        if (!top.length) { chapters.replaceChildren(node('p', 'depth-note', 'Este libro no trae índice de capítulos; usa la búsqueda.')); return; }
        const list = node('ol', 'collection-toc');
        for (const chapter of top) {
          const entry = node('li');
          entry.append(node('span', '', chapter.titulo), node('span', 'depth-where', place(book.formato, chapter.pagina)));
          list.append(entry);
        }
        chapters.replaceChildren(list);
      } catch (error) {
        delete item.dataset.loaded;
        chapters.replaceChildren(node('p', 'depth-note', failure(error)));
      }
    });
    return item;
  }

  function shelf(books) {
    const topics = [...new Set(books.flatMap(book => book.temas || []))].sort((a, b) => a.localeCompare(b, 'es', {sensitivity: 'base'}));
    const wrap = node('div', 'collection-shelf');
    const label = node('label', 'field-label', 'Libros por tema');
    label.htmlFor = 'collectionTopic';
    const select = node('select');
    select.id = 'collectionTopic';
    for (const topic of topics) select.append(Object.assign(node('option', '', topic), {value: topic}));
    select.value = topics.includes('python') ? 'python' : topics[0] || '';
    const count = node('p', 'depth-note');
    count.setAttribute('role', 'status');
    const list = node('div', 'collection-books');
    const show = () => {
      const chosen = books.filter(book => (book.temas || []).includes(select.value));
      count.textContent = chosen.length + (chosen.length === 1 ? ' libro' : ' libros') + ' con el tema «' + select.value + '»';
      list.replaceChildren(...chosen.map(bookItem));
    };
    select.onchange = show;
    wrap.append(label, select, count, list);
    show();
    return wrap;
  }

  async function load() {
    if (typeof accountApi === 'undefined') { body.replaceChildren(node('p', 'depth-note', OFFLINE)); return; }
    body.replaceChildren(node('p', 'depth-note', 'Abriendo tu colección…'));
    try {
      const [status, {items = []}] = await Promise.all([accountApi.api.libraryStatus(), accountApi.api.libraryBooks()]);
      loaded = true;
      const summary = node('p', 'collection-summary',
        status.documentos + ' libros indexados · ' + status.paginas.toLocaleString('es') + ' páginas con texto' +
        (status.escaneados ? ' · ' + status.escaneados + (status.escaneados === 1 ? ' escaneado' : ' escaneados') + ' sin texto' : ''));
      const privacy = node('p', 'depth-note', 'Todo se consulta en este equipo: nada de tu colección se sube a GitHub, a la cuenta ni a la IA externa.');
      body.replaceChildren(summary, privacy, searchForm(), shelf(items));
    } catch (error) {
      body.replaceChildren(node('p', 'depth-note', failure(error)));
      const retry = node('button', 'btn', 'Reintentar');
      retry.type = 'button';
      retry.onclick = load;
      body.append(retry);
    }
  }

  panel.addEventListener('toggle', () => { if (panel.open && !loaded) load(); });
})();
