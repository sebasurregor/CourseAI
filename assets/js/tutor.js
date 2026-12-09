/* Tutor de estudio con IA local (Ollama, a través de server/ai.mjs).
   - Panel lateral disponible desde cualquier lección o ejercicio, con modos (no me acuerdo, pista…).
   - Respuesta en streaming (NDJSON), con botón Detener, errores claros y Reintentar.
   - Todo se pinta con textContent; la conversación solo vive en memoria y nunca se guarda sola.
   - review(): revisión de un ejercicio del Laboratorio sin entregar la solución.
   API pública: window.RoadmapApp.tutor = {mount, setContext, review}. */
(() => {
  const core = tutorCore;
  const NS = 'http://www.w3.org/2000/svg';
  const OFFLINE = 'El tutor necesita el servidor local: ejecuta npm start y abre http://localhost:8787.';
  const ICONS = {
    chat: ['M4 5h16v11H9l-5 4z', 'M8 9.5h8M8 12.5h5'],
    close: ['M6 6l12 12M18 6 6 18'],
    copy: ['M8 8h11v12H8z', 'M5 16V4h11'],
    note: ['M5 4h11l3 3v13H5z', 'M8 10h8M8 14h6']
  };
  let context = null;
  let ui = null;

  function node(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }
  function icon(name) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    for (const d of ICONS[name]) {
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      svg.append(path);
    }
    return svg;
  }
  function button(className, text, iconName) {
    const item = node('button', className);
    item.type = 'button';
    if (iconName) item.append(icon(iconName));
    item.append(node('span', '', text));
    return item;
  }
  function renderParts(target, parts) {
    for (const part of parts) target.append(part.code ? node('code', '', part.text) : part.strong ? node('strong', '', part.text) : document.createTextNode(part.text));
  }
  function renderText(target, text) {
    const fragment = document.createDocumentFragment();
    for (const block of core.blocks(text)) {
      if (block.type === 'code') {
        const pre = node('pre', 'tutor-code');
        pre.append(node('code', '', block.text));
        fragment.append(pre);
      } else if (block.type === 'ul' || block.type === 'ol') {
        const list = node(block.type);
        for (const item of block.items) { const li = node('li'); renderParts(li, item); list.append(li); }
        fragment.append(list);
      } else {
        const paragraph = node('p', block.type === 'h' ? 'tutor-h' : '');
        renderParts(paragraph, block.parts);
        fragment.append(paragraph);
      }
    }
    target.replaceChildren(fragment);
  }

  /* ---------- Red ---------- */
  async function readJson(response) {
    const text = await response.text().catch(() => '');
    try { return text ? JSON.parse(text) : null; } catch { return null; }
  }
  function toError(status, data) {
    if (typeof accountApi !== 'undefined') return accountApi.toError(status, data);
    return Object.assign(Error(typeof data?.error === 'string' ? data.error : 'Algo salió mal.'), {status, data});
  }
  /* Sin servidor de la academia (archivo abierto directamente o servidor estático). */
  function explain(error) {
    const offline = error?.status === 0 || [404, 405, 501].includes(error?.status) && !error?.data?.error;
    return offline ? OFFLINE : (error?.message || 'El tutor no pudo responder. Vuelve a intentarlo.');
  }
  async function post(path, body, signal) {
    let response;
    try {
      response = await fetch(path, {method: 'POST', credentials: 'same-origin', cache: 'no-store',
        headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body), signal});
    } catch (error) {
      if (error?.name === 'AbortError') throw error;
      throw Object.assign(Error(OFFLINE), {status: 0});
    }
    if (!response.ok) throw toError(response.status, await readJson(response));
    return response;
  }
  async function fetchStatus() {
    try {
      const response = await fetch('/api/ai/status', {credentials: 'same-origin', cache: 'no-store'});
      const data = await readJson(response);
      if (response.ok && data) return data;
      return typeof data?.error === 'string' ? {error: data.error} : null;
    } catch {
      return null;
    }
  }

  /* El contexto solo vale mientras su vista sigue abierta. */
  function activeContext() {
    if (!context) return null;
    const view = document.querySelector('.view.active');
    return view && view.id === 'view-' + context.view ? context : null;
  }
  function setContext(next) {
    context = next || null;
    if (context?.kind === 'exercise') warm();
    ui?.refreshContext();
  }

  /* Precarga del modelo al entrar al Laboratorio o abrir el Tutor: la primera respuesta no espera la carga. */
  let lastWarm = 0;
  function warm() {
    if (Date.now() - lastWarm < 240000) return;
    lastWarm = Date.now();
    fetch('/api/ai/preload', {method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: {'Content-Type': 'application/json'}, body: '{}'})
      .then(readJson).then(data => { if (data?.loaded) ui?.markLoaded(); }).catch(() => {});
  }

  /* Lee un flujo NDJSON del servidor y entrega cada evento validado. */
  async function readEvents(response, onEvent) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, {stream: true});
      const {lines, rest} = core.splitLines(buffer);
      buffer = rest;
      for (const line of lines) {
        const event = core.parseEvent(line);
        if (event?.type === 'error') throw Object.assign(Error(event.message), {status: 502, data: {error: event.message}});
        if (event) onEvent(event);
      }
    }
  }
  const seconds = ms => (ms / 1000).toLocaleString('es', {maximumFractionDigits: 1}) + ' s';
  const citeText = cite => cite.titulo + (cite.pagina ? (cite.formato === 'PDF' ? ', pág. ' : ', sección ') + cite.pagina : '');

  /* ---------- Revisión de un ejercicio ---------- */
  const SECTIONS = [['resumen', ''], ['bien', 'Lo que va bien'], ['mejorar', 'Para mejorar'], ['siguientePaso', 'Siguiente paso'], ['pregunta', 'Para pensar']];
  const running = new WeakMap();

  /* Resultado de las pruebas con su origen: el del navegador es formativo; el del servidor, verificado. */
  function objectiveLine(results) {
    const value = core.objective(results);
    const line = node('p', 'ai-review-objective');
    if (value) {
      const origin = core.ORIGINS[value.origen];
      line.dataset.state = value.passed === value.total ? 'ok' : 'fail';
      line.dataset.origin = value.origen;
      line.append(node('strong', '', 'Pruebas automáticas'), node('span', '', value.passed + ' de ' + value.total + ' casos superados · ' + origin.label),
        node('small', 'ai-review-origin', origin.help));
    } else {
      line.dataset.state = 'none';
      line.append(node('strong', '', 'Pruebas automáticas'), node('span', '', 'aún sin ejecutar: la corrección no se podrá evaluar'));
    }
    return line;
  }
  /* Ranuras en orden fijo: cada campo aparece cuando el servidor lo da por completo. */
  function fillSection(slot, name, value) {
    slot.replaceChildren();
    if (name === 'resumen') {
      if (value) slot.append(node('p', 'ai-review-summary', value));
    } else if (name === 'pregunta') {
      if (value) { const box = node('p', 'ai-review-question'); box.append(node('strong', '', 'Para pensar'), node('span', '', value)); slot.append(box); }
    } else if (Array.isArray(value)) {
      if (value.length) { const ul = node('ul'); for (const item of value) ul.append(node('li', '', item)); slot.append(node('h4', '', SECTIONS.find(([key]) => key === name)[1]), ul); }
    } else if (value) {
      slot.append(node('h4', '', 'Siguiente paso'), node('p', '', value));
    }
    slot.hidden = !slot.childElementCount;
  }
  /* Calificación: puntuación sobre los criterios con evidencia y cobertura de la rúbrica. */
  function scoreboard(criterios) {
    const value = core.score(criterios);
    const box = node('div', 'ai-score');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Calificación');
    const points = node('p', 'ai-score-points');
    points.append(node('strong', '', value.puntos === null ? '—' : String(value.puntos)), node('span', '', value.puntos === null ? 'sin criterios evaluables' : '/100'));
    const coverage = node('p', 'ai-score-coverage');
    coverage.append(node('strong', '', value.evaluados + ' de ' + value.total + ' criterios con evidencia'), node('span', '', 'Cobertura de la rúbrica: ' + value.cobertura + ' %'));
    box.append(points, coverage, node('small', 'ai-score-help', 'La puntuación promedia solo los criterios evaluados (cumple 1, mejorable ½, no cumple 0).'));
    return box;
  }
  const sourceText = item => core.SOURCES[item.fuente] + (item.fuente === 'estatico' && item.convencion ? ' · convención' : '');
  /* Rúbrica plegable: la marca de cada criterio se ve siempre; la evidencia, al abrirla. */
  function rubric(criterios) {
    const box = node('details', 'ai-rubric');
    const summary = node('summary');
    summary.append(node('strong', '', 'Rúbrica'), node('span', 'ai-rubric-marks', criterios.map(item => core.LEVELS[item.nivel].mark).join(' ')), node('small', '', 'Ver la evidencia de cada criterio'));
    box.append(summary);
    const list = node('ul');
    for (const item of criterios) {
      const level = core.LEVELS[item.nivel];
      const row = node('li', 'ai-criterion');
      row.dataset.level = item.nivel;
      row.dataset.source = item.fuente;
      const head = node('span', 'ai-criterion-head');
      head.append(node('span', 'ai-criterion-mark', level.mark), node('strong', '', item.etiqueta), node('span', 'ai-source', sourceText(item)), node('span', 'ai-criterion-level', level.label));
      // Evidencia verificable: línea y fragmento de tu código, y una explicación breve del criterio.
      const evidence = node('span', 'ai-criterion-evidence');
      if (item.fragmento) evidence.append(node('code', 'ai-criterion-code', (item.linea ? 'L' + item.linea + ' · ' : '') + item.fragmento));
      evidence.append(node('span', '', item.explicacion + (item.fuente === 'pruebas' && item.origen ? ' (' + core.ORIGINS[item.origen].label + ')' : '')));
      row.append(head, evidence);
      list.append(row);
    }
    box.append(list);
    return box;
  }
  function findingItem(item) {
    const li = node('li', 'ai-finding');
    li.dataset.severity = item.severidad;
    if (item.fragmento || item.linea) li.append(node('code', 'ai-criterion-code', (item.linea ? 'L' + item.linea : '') + (item.fragmento ? (item.linea ? ' · ' : '') + item.fragmento : '')));
    li.append(node('span', '', item.mensaje));
    return li;
  }
  /* Análisis estático: comprobaciones de una herramienta en el servidor, separadas de la opinión de la IA.
     Se abre solo si encontró errores; las convenciones de estilo nunca se presentan como errores. */
  function staticSection(data) {
    const box = node('details', 'ai-static');
    const failed = data.requisitos.filter(item => !item.cumple).length;
    const errors = data.errores.length;
    box.open = errors + failed > 0;
    // Errores, restricciones incumplidas y convenciones se cuentan por separado: una convención nunca es un error.
    const counts = [
      errors ? errors + (errors === 1 ? ' posible error' : ' posibles errores') : '',
      failed ? failed + (failed === 1 ? ' restricción sin cumplir' : ' restricciones sin cumplir') : '',
      data.convenciones.length ? data.convenciones.length + (data.convenciones.length === 1 ? ' convención' : ' convenciones') : ''
    ].filter(Boolean);
    const summary = node('summary');
    summary.append(node('strong', '', 'Análisis estático'), node('span', 'ai-source', 'Herramienta · servidor'),
      node('span', 'ai-static-count', errors + failed ? counts.join(' · ') : ['Sin errores detectados', ...counts].join(' · ')));
    box.append(summary, node('p', 'tutor-note', 'Lo calcula el servidor con ' + (data.herramientas.map(item => item.nombre).join(' y ') || 'Python ast') +
      ' sin ejecutar tu código. Son comprobaciones automáticas, no opiniones de la IA.'));
    const group = (title, items, render) => {
      if (!items.length) return;
      const list = node('ul');
      for (const item of items) list.append(render(item));
      box.append(node('h5', '', title), list);
    };
    group('Posibles errores', data.errores, findingItem);
    group('Restricciones del enunciado', data.requisitos, item => {
      const li = node('li', 'ai-finding');
      li.dataset.severity = item.cumple ? 'ok' : 'error';
      li.append(node('span', 'ai-finding-mark', item.cumple ? '✓' : '✗'), node('span', '', (item.linea ? 'L' + item.linea + ' · ' : '') + item.mensaje));
      return li;
    });
    group('Convenciones de estilo (no son errores)', data.convenciones, findingItem);
    return box;
  }
  /* Actividad recomendada: la decide el servidor con las pruebas; el botón lleva directamente a ella. */
  function nextActivity(next, act) {
    if (!next) return null;
    const box = node('section', 'ai-next');
    box.append(node('h4', '', 'Actividad recomendada'), node('p', '', next.motivo));
    const handler = next.tipo === 'ejercicio' ? act.openExercise && (() => act.openExercise(next.id))
      : next.tipo === 'leccion' ? act.openLesson && (() => act.openLesson(next.id)) : act.edit;
    if (handler && (next.id || next.tipo === 'editor')) {
      const go = button('btn primary', next.tipo === 'ejercicio' ? 'Ir al taller «' + next.titulo + '»' : next.tipo === 'leccion' ? 'Repasar «' + next.titulo + '»' : 'Volver al editor y ejecutar los casos');
      go.onclick = handler;
      box.append(go);
    } else {
      box.append(node('p', '', next.titulo));
    }
    return box;
  }
  const referenceText = ref => ref.titulo + (ref.autor ? ' · ' + ref.autor : '') + (ref.edicion ? ' (' + ref.edicion + ')' : '') + (ref.donde ? ' · ' + ref.donde : '') +
    (ref.pagina ? (ref.unidad === 'sección' ? ' · sección ' + ref.pagina : ' · pág. ' + (ref.impresa ? ref.impresa + ' (PDF ' + ref.pagina + ')' : ref.pagina)) : '') +
    (ref.licencia ? ' · ' + ref.licencia : '');
  /* Para seguir aprendiendo, plegado: referencias verificadas, biblioteca, lección y talleres del tema. */
  function links(enlaces, act) {
    const box = node('details', 'ai-links');
    const summary = node('summary');
    summary.append(node('strong', '', 'Para seguir aprendiendo'), node('small', '', enlaces.referencias.length ? enlaces.referencias.length + (enlaces.referencias.length === 1 ? ' referencia verificada' : ' referencias verificadas') : 'lección y talleres del tema'));
    box.append(summary);
    const list = node('ul');
    const row = (label, content) => { const li = node('li'); li.append(node('strong', '', label + ': ')); li.append(...content); list.append(li); };
    for (const ref of enlaces.referencias) row('Referencia verificada', [node('span', '', referenceText(ref))]);
    if (enlaces.fuentes.length) row('En tu biblioteca', [node('span', '', enlaces.fuentes.map(citeText).join(' · '))]);
    const go = (text, handler) => { const link = button('ai-link', text); link.onclick = handler; return link; };
    if (enlaces.leccion) row('Repasa la lección', [act.openLesson && enlaces.leccion.id ? go(enlaces.leccion.titulo, () => act.openLesson(enlaces.leccion.id)) : node('span', '', enlaces.leccion.titulo)]);
    if (enlaces.ejercicios.length) row('Practica también', enlaces.ejercicios.map(item => act.openExercise && item.id ? go(item.titulo, () => act.openExercise(item.id)) : node('span', '', item.titulo)));
    if (!list.childElementCount) return null;
    box.append(list);
    return box;
  }
  function historyList(items) {
    if (!items.length) return node('p', 'tutor-note', 'Todavía no hay evaluaciones guardadas de este ejercicio.');
    const list = node('ol', 'ai-history-list');
    for (const item of items) {
      const li = node('li');
      const date = new Date(item.fecha);
      const head = node('span', 'ai-history-head');
      head.append(node('strong', '', Number.isNaN(date.getTime()) ? '' : date.toLocaleString('es', {dateStyle: 'medium', timeStyle: 'short'})),
        node('span', '', Number.isInteger(item.total) ? item.passed + ' de ' + item.total + ' casos' + (item.origen === 'servidor' ? ' · verificado' : '') : 'sin pruebas'));
      const marks = (Array.isArray(item.criterios) ? item.criterios : []).map(c => (core.LEVELS[c?.nivel] || core.LEVELS.no_evaluable).mark).join(' ');
      li.append(head, node('span', 'ai-history-marks', marks), node('span', '', typeof item.resumen === 'string' ? item.resumen.slice(0, 300) : ''));
      list.append(li);
    }
    return list;
  }
  async function showHistory(box, toggle, exerciseId) {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    box.hidden = !open;
    if (!open) return;
    box.replaceChildren(node('p', 'tutor-note', 'Cargando tu historial…'));
    try {
      const response = await fetch('/api/ai/reviews?exerciseId=' + encodeURIComponent(exerciseId), {credentials: 'same-origin', cache: 'no-store'});
      const data = await readJson(response);
      if (response.status === 401) return box.replaceChildren(node('p', 'tutor-note', 'Inicia sesión para guardar tus evaluaciones y verlas aquí.'));
      if (!response.ok) throw toError(response.status, data);
      box.replaceChildren(historyList(Array.isArray(data?.items) ? data.items : []));
    } catch (error) {
      box.replaceChildren(node('p', 'tutor-note is-error', explain(error)));
    }
  }

  /* actions (opcional, lo da el Laboratorio): edit vuelve al editor, current devuelve el código y los
     resultados actuales para revisar de nuevo, openLesson y openExercise navegan a la actividad. */
  async function review(container, {exerciseId, code, results, actions = {}}) {
    if (!container) return;
    running.get(container)?.abort();
    container.hidden = false;
    if (!String(code || '').trim()) {
      container.replaceChildren(node('p', 'tutor-note is-error', 'Escribe tu código antes de pedir una revisión.'));
      return;
    }
    const controller = new AbortController();
    running.set(container, controller);
    const started = performance.now();
    // El contenedor ya es una región aria-live: los avances se anuncian sin otra región anidada.
    const status = node('p', 'ai-review-status', 'Revisando tu código…');
    const body = node('div', 'ai-review-body');
    const slots = Object.fromEntries(SECTIONS.map(([name]) => { const slot = node('div', 'ai-review-slot'); slot.hidden = true; body.append(slot); return [name, slot]; }));
    const controls = node('div', 'ai-review-actions');
    const stop = button('btn', 'Detener');
    stop.onclick = () => controller.abort();
    controls.append(stop);
    const note = node('p', 'tutor-note', 'Evaluación formativa con IA: puede equivocarse. Las pruebas automáticas deciden si el código es correcto.');
    let objective = objectiveLine(results);
    let analysis = null;
    const toEditor = () => { const back = button('btn', 'Volver al editor'); back.onclick = () => actions.edit(); return back; };
    container.setAttribute('aria-busy', 'true');
    container.replaceChildren(objective, status, body, controls, note);
    let profile = '';
    try {
      const response = await post('/api/ai/review', {exerciseId, code, results: results || null}, controller.signal);
      let result = null;
      await readEvents(response, event => {
        if (event.type === 'meta' && event.profile) profile = event.profile;
        // El servidor confirma el resultado y su origen (y lo sustituye si pudo verificarlo él mismo).
        if (event.type === 'meta' && event.objective) { const line = objectiveLine(event.objective); objective.replaceWith(line); objective = line; }
        // El análisis estático llega antes que la IA y se queda aunque el modelo falle.
        if (event.type === 'static') { const section = staticSection(event.estatico); (analysis ? analysis.replaceWith(section) : status.after(section)); analysis = section; }
        if (event.type === 'queue') status.textContent = 'En cola: ' + event.position + (event.position === 1 ? ' revisión' : ' revisiones') + ' antes que la tuya…';
        if (event.type === 'field') { fillSection(slots[event.name], event.name, event.value); status.textContent = 'Revisando tu código…'; }
        if (event.type === 'result') result = event;
      });
      if (!result) throw Object.assign(Error('La revisión no terminó. Vuelve a intentarlo.'), {status: 502, data: {error: 'incompleta'}});
      const data = result.review;
      for (const [name] of SECTIONS) fillSection(slots[name], name, data[name]);
      if (data.estatico && !analysis) { analysis = staticSection(data.estatico); status.after(analysis); }
      objective.after(scoreboard(data.criterios));
      const extra = [rubric(data.criterios), nextActivity(data.enlaces.siguiente, actions), links(data.enlaces, actions)].filter(Boolean);
      body.after(...extra);
      status.textContent = (result.cached ? 'Revisión guardada de este mismo código' : 'Revisión lista en ' + seconds(performance.now() - started)) +
        ' · ' + (data.modelo || 'IA local') + (core.PROFILES[data.perfil || profile] ? ' · perfil ' + core.PROFILES[data.perfil || profile] : '');
      const toggle = button('btn', 'Historial de evaluaciones');
      toggle.setAttribute('aria-expanded', 'false');
      const box = node('div', 'ai-history');
      box.hidden = true;
      toggle.onclick = () => showHistory(box, toggle, exerciseId);
      // Corregir y volver a evaluar sin perder el sitio: el editor y una revisión nueva con el código actual.
      const again = button('btn', 'Revisar de nuevo');
      again.onclick = () => review(container, {exerciseId, code, results, ...(actions.current ? actions.current() : {}), actions});
      controls.replaceChildren(...[actions.edit ? toEditor() : null, again, toggle].filter(Boolean));
      controls.after(box);
    } catch (error) {
      if (error?.name === 'AbortError') {
        status.textContent = 'Revisión detenida.';
      } else {
        status.textContent = '';
        status.append(node('span', 'is-error', explain(error)));
      }
      const retry = button('btn', 'Reintentar');
      retry.onclick = () => review(container, {exerciseId, code, results, actions});
      controls.replaceChildren(...[retry, actions.edit ? toEditor() : null].filter(Boolean));
    } finally {
      if (running.get(container) === controller) running.delete(container);
      container.removeAttribute('aria-busy');
    }
  }

  /* ---------- Panel del tutor ---------- */
  function mount({toast = () => {}, appendNote} = {}) {
    if (ui) return ui;
    const fab = button('tutor-fab', 'Tutor IA', 'chat');
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-controls', 'tutorPanel');

    const panel = node('section', 'tutor-panel');
    Object.assign(panel, {id: 'tutorPanel', hidden: true});
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'false');
    panel.setAttribute('aria-labelledby', 'tutorTitle');

    const head = node('header', 'tutor-head');
    const heading = node('div', 'tutor-heading');
    const title = node('h2', '', 'Tutor de estudio');
    title.id = 'tutorTitle';
    const pill = node('span', 'tutor-pill');
    pill.dataset.tone = 'off';
    const pillText = node('span', '', 'Comprobando…');
    pill.append(node('span', 'tutor-dot'), pillText);
    heading.append(title, pill);
    const close = node('button', 'tutor-icon-btn');
    close.type = 'button';
    close.setAttribute('aria-label', 'Cerrar el tutor');
    close.append(icon('close'));
    head.append(heading, close);

    const contextLine = node('p', 'tutor-context');
    const help = node('div', 'tutor-help');
    help.hidden = true;
    const helpText = node('p');
    const recheck = button('btn', 'Comprobar de nuevo');
    help.append(helpText, recheck);

    const log = node('div', 'tutor-log');
    log.setAttribute('aria-label', 'Conversación con el tutor');
    log.tabIndex = 0;
    const empty = node('div', 'tutor-empty');
    empty.append(node('strong', '', '¿Te quedaste en blanco?'),
      node('p', '', 'Elige qué necesitas y escribe tu duda. Por ejemplo: «No me acuerdo de la diferencia entre / y //».'));

    const form = node('form', 'tutor-form');
    form.noValidate = true;
    const modes = node('fieldset', 'tutor-modes');
    modes.append(node('legend', '', '¿Qué necesitas?'));
    for (const mode of core.MODES) {
      const label = node('label', 'tutor-mode');
      const input = node('input');
      Object.assign(input, {type: 'radio', name: 'tutorMode', value: mode.id, checked: mode.id === core.MODES[0].id});
      label.append(input, node('span', '', mode.label));
      modes.append(label);
    }
    const fieldLabel = node('label', 'tutor-label', 'Tu pregunta');
    fieldLabel.htmlFor = 'tutorMessage';
    const textarea = node('textarea');
    Object.assign(textarea, {id: 'tutorMessage', rows: 3, maxLength: core.LIMIT, placeholder: core.MODES[0].placeholder});
    textarea.setAttribute('aria-describedby', 'tutorCount tutorError tutorDisclaimer');
    const fieldError = node('p', 'tutor-error');
    fieldError.id = 'tutorError';
    const meta = node('div', 'tutor-meta');
    const include = node('input');
    Object.assign(include, {type: 'checkbox', checked: true, id: 'tutorIncludeCode'});
    const includeLabel = node('label', 'tutor-include');
    includeLabel.append(include, node('span', '', 'Incluir mi código actual'));
    includeLabel.hidden = true;
    const counter = node('span', 'tutor-count', '0 / ' + core.LIMIT);
    counter.id = 'tutorCount';
    meta.append(includeLabel, counter);
    const actions = node('div', 'tutor-actions');
    const send = node('button', 'btn primary', 'Enviar');
    send.type = 'submit';
    const stop = button('btn', 'Detener');
    stop.hidden = true;
    const reset = button('tutor-link', 'Nueva conversación');
    actions.append(send, stop, reset);
    const disclaimer = node('p', 'tutor-note', 'La IA puede equivocarse: comprueba lo que te diga en el taller. Te guía con pistas, no resuelve tus ejercicios, y la conversación no se guarda.');
    disclaimer.id = 'tutorDisclaimer';
    form.append(modes, fieldLabel, textarea, fieldError, meta, actions, disclaimer);
    const announcer = node('p', 'sr-only');
    announcer.setAttribute('role', 'status');
    panel.append(head, contextLine, help, log, form, announcer);
    document.body.append(fab, panel);

    const messages = [];
    const hintLevels = new Map();
    let controller = null;
    let status;

    const selectedMode = () => form.querySelector('input[name=tutorMode]:checked')?.value || core.MODES[0].id;
    const nearBottom = () => log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    function showEmpty() { if (!log.children.length) log.append(empty); }

    async function updateStatus() {
      pill.dataset.tone = 'off';
      pillText.textContent = 'Comprobando…';
      recheck.disabled = true;
      status = core.statusView(await fetchStatus());
      recheck.disabled = false;
      pill.dataset.tone = status.tone;
      pillText.textContent = status.label;
      help.hidden = status.ready;
      helpText.textContent = status.help;
      send.disabled = !status.ready || Boolean(controller);
      send.title = status.ready ? '' : status.help;
      return status;
    }
    function refreshContext() {
      const current = activeContext();
      contextLine.replaceChildren();
      if (current) {
        contextLine.append(node('span', '', current.kind === 'exercise' ? 'Sobre el ejercicio' : 'Sobre la lección'), node('strong', '', current.title));
      } else {
        contextLine.append(node('span', '', 'Pregunta general · abre una lección o un ejercicio para darle contexto'));
      }
      includeLabel.hidden = !(current && typeof current.code === 'function');
    }
    function open() {
      panel.hidden = false;
      fab.setAttribute('aria-expanded', 'true');
      refreshContext();
      showEmpty();
      if (!status || !status.ready || status.idle) updateStatus().then(current => { if (current.ready) warm(); });
      textarea.focus();
    }
    /* La precarga terminó: el modelo ya está en memoria. */
    function markLoaded() {
      if (!status?.idle) return;
      status = {...status, idle: false, label: status.label.replace(/^En reposo/, 'Listo')};
      pillText.textContent = status.label;
    }
    function hide() {
      panel.hidden = true;
      fab.setAttribute('aria-expanded', 'false');
      fab.focus();
    }
    function bubble(role) {
      const item = node('article', 'tutor-msg is-' + role);
      item.setAttribute('aria-label', role === 'user' ? 'Tu mensaje' : 'Respuesta del tutor');
      const body = node('div', 'tutor-msg-body');
      item.append(body);
      empty.remove();
      log.append(item);
      return {item, body};
    }
    function finish(entry, view) {
      const tools = node('div', 'tutor-msg-tools');
      if (entry.citations?.length) {
        const sources = node('ol', 'tutor-sources');
        sources.setAttribute('aria-label', 'Fuentes de tu biblioteca');
        for (const cite of entry.citations) {
          sources.append(node('li', '', cite.titulo + (cite.capitulo ? ' · ' + cite.capitulo : '') + (cite.pagina ? (cite.formato === 'PDF' ? ' · pág. ' : ' · sección ') + cite.pagina : '') +
            (cite.licencia ? ' · ' + cite.licencia : '')));
        }
        view.item.append(node('p', 'tutor-sources-title', 'Fuentes de tu biblioteca'), sources);
      }
      const copy = button('tutor-tool', 'Copiar', 'copy');
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText(entry.content); toast('Respuesta copiada.'); }
        catch { toast('No se pudo copiar. Selecciona el texto y cópialo.'); }
      };
      tools.append(copy);
      if (typeof appendNote === 'function') {
        const save = button('tutor-tool', 'Guardar en mi bitácora', 'note');
        save.onclick = () => {
          const where = entry.context ? ' · ' + entry.context : '';
          appendNote('Tutor IA' + where + ' · ' + new Date().toLocaleDateString('es') + '\nPregunta: ' + entry.question + '\n' + entry.content.slice(0, 2000));
          save.disabled = true;
          save.lastChild.textContent = 'Guardado en tu bitácora';
          toast('Guardado en tu bitácora (Biblioteca → Mi bitácora de aprendizaje).');
        };
        tools.append(save);
      }
      view.item.append(tools);
    }
    function busy(on) {
      send.hidden = on;
      stop.hidden = !on;
      send.disabled = on || !status?.ready;
      textarea.toggleAttribute('aria-busy', on);
    }

    /* La solución completa nunca llega con las pistas: la persona la pide y la confirma de forma explícita. */
    function solutionOffer() {
      const box = node('div', 'tutor-solution');
      const open = button('btn', 'Ver una solución completa');
      open.onclick = () => {
        const yes = button('btn primary', 'Sí, mostrar la solución');
        const no = button('btn', 'Seguir intentándolo');
        yes.onclick = () => { box.remove(); ask('Muéstrame una solución completa de este ejercicio.', 'solucion', {confirmar: true}); };
        no.onclick = () => box.replaceChildren(node('p', 'tutor-note', 'Bien pensado: vuelve a tu código con la pista 3.'));
        const question = node('p', '', 'Ver la solución antes de resolverlo reduce lo que aprendes. ¿Quieres verla de todos modos?');
        box.setAttribute('role', 'group');
        box.setAttribute('aria-label', 'Confirmar la solución completa');
        box.replaceChildren(question, yes, no);
        yes.focus();
      };
      box.append(open);
      return box;
    }

    async function ask(question, mode, extra = {}) {
      const current = activeContext();
      const body = {...extra, mode, message: question, history: core.history(messages)};
      if (current?.lessonId) body.lessonId = current.lessonId;
      if (current?.exerciseId) body.exerciseId = current.exerciseId;
      if (current && typeof current.code === 'function' && include.checked) body.code = String(current.code() || '').slice(0, 8000);
      // Escalera de pistas: cada pista sobre el mismo ejercicio o lección revela un poco más (máximo 3).
      const hint = mode === 'pista' ? core.nextHintLevel(hintLevels, current?.exerciseId || current?.lessonId || 'general') : 0;
      if (hint) body.nivel = hint;
      const user = {role: 'user', content: question};
      messages.push(user);
      renderText(bubble('user').body, question);
      const entry = {role: 'assistant', content: '', question, context: current?.title || '', citations: []};
      const view = bubble('assistant');
      view.item.setAttribute('aria-busy', 'true');
      view.body.replaceChildren(node('p', 'tutor-typing', 'Pensando…'));
      log.scrollTop = log.scrollHeight;
      controller = new AbortController();
      busy(true);
      let frame = 0;
      const paint = () => {
        frame = 0;
        const stick = nearBottom();
        renderText(view.body, entry.content);
        if (stick) log.scrollTop = log.scrollHeight;
      };
      let truncated = false;
      try {
        const response = await post('/api/ai/chat', body, controller.signal);
        await readEvents(response, event => {
          if (event.type === 'meta') entry.citations = event.citations;
          if (event.type === 'queue' && !entry.content) view.body.replaceChildren(node('p', 'tutor-typing', 'En cola: ' + event.position + (event.position === 1 ? ' consulta' : ' consultas') + ' antes que la tuya…'));
          if (event.type === 'done') truncated = Boolean(event.truncated);
          if (event.type === 'text') {
            if (!entry.content) markLoaded();
            entry.content += event.text;
            if (!frame) frame = requestAnimationFrame(paint);
          }
        });
        if (frame) cancelAnimationFrame(frame);
        paint();
        if (!entry.content.trim()) throw Object.assign(Error('El modelo no devolvió texto. Vuelve a intentarlo.'), {status: 502, data: {error: 'vacío'}});
        messages.push(entry);
        if (hint) view.item.append(node('p', 'tutor-note', 'Pista ' + hint + ' de 3' + (hint === 3 ? ': la siguiente vez, intenta tú el primer paso.' : '.')));
        if (hint === 3 && current?.exerciseId) view.item.append(solutionOffer());
        if (mode === 'solucion') view.item.append(node('p', 'tutor-note', 'Solución propuesta por la IA: compruébala con Probar casos y modifícala para ver si la entiendes.'));
        if (truncated) view.item.append(node('p', 'tutor-note', 'La respuesta se recortó por longitud. Pide la continuación si la necesitas.'));
        finish(entry, view);
        announcer.textContent = 'Respuesta del tutor lista.';
      } catch (error) {
        if (frame) cancelAnimationFrame(frame);
        if (error?.name === 'AbortError') {
          if (entry.content.trim()) { paint(); messages.push(entry); finish(entry, view); }
          view.item.append(node('p', 'tutor-note', 'Respuesta detenida.'));
        } else {
          messages.splice(messages.indexOf(user), 1);
          view.item.classList.add('is-error');
          view.body.replaceChildren(node('p', '', explain(error)));
          const retry = button('btn', 'Reintentar');
          retry.onclick = () => { view.item.previousElementSibling?.remove(); view.item.remove(); ask(question, mode, extra); };
          view.item.append(retry);
          announcer.textContent = 'El tutor no pudo responder.';
          if (error?.status === 0 || error?.status === 503) updateStatus();
        }
      } finally {
        view.item.removeAttribute('aria-busy');
        controller = null;
        busy(false);
      }
    }

    fab.onclick = () => (panel.hidden ? open() : hide());
    close.onclick = hide;
    recheck.onclick = updateStatus;
    stop.onclick = () => controller?.abort();
    reset.onclick = () => {
      controller?.abort();
      messages.length = 0;
      log.replaceChildren(empty);
      textarea.focus();
    };
    modes.onchange = () => {
      textarea.placeholder = core.MODES.find(mode => mode.id === selectedMode())?.placeholder || '';
      textarea.focus();
    };
    textarea.oninput = () => {
      counter.textContent = textarea.value.length + ' / ' + core.LIMIT;
      counter.classList.toggle('is-near', textarea.value.length > core.LIMIT * .9);
      if (textarea.value.trim()) { fieldError.textContent = ''; textarea.removeAttribute('aria-invalid'); }
    };
    textarea.onkeydown = event => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); form.requestSubmit(); }
    };
    form.onsubmit = event => {
      event.preventDefault();
      if (controller) return;
      const question = textarea.value.trim();
      if (!question) {
        fieldError.textContent = 'Escribe tu pregunta para que el tutor pueda ayudarte.';
        textarea.setAttribute('aria-invalid', 'true');
        textarea.focus();
        return;
      }
      if (!status?.ready) { updateStatus(); return; }
      textarea.value = '';
      textarea.oninput();
      ask(question, selectedMode());
    };
    panel.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.stopPropagation(); hide(); }
    });

    ui = {open, hide, refreshContext, updateStatus, markLoaded};
    return ui;
  }

  window.RoadmapApp = window.RoadmapApp || {};
  window.RoadmapApp.tutor = {mount, setContext, review};
})();
