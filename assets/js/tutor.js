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
    ui?.refreshContext();
  }

  /* ---------- Revisión de un ejercicio ---------- */
  function reviewCard(data) {
    const fragment = document.createDocumentFragment();
    if (data.resumen) fragment.append(node('p', 'ai-review-summary', String(data.resumen)));
    const list = (title, items) => {
      if (!Array.isArray(items) || !items.length) return;
      const ul = node('ul');
      for (const item of items) ul.append(node('li', '', String(item)));
      fragment.append(node('h4', '', title), ul);
    };
    list('Lo que va bien', data.bien);
    list('Para mejorar', data.mejorar);
    if (data.siguientePaso) fragment.append(node('h4', '', 'Siguiente paso'), node('p', '', String(data.siguientePaso)));
    if (data.pregunta) {
      const question = node('p', 'ai-review-question');
      question.append(node('strong', '', 'Para pensar'), node('span', '', String(data.pregunta)));
      fragment.append(question);
    }
    fragment.append(node('p', 'tutor-note', 'Revisión de ' + (typeof data.model === 'string' && data.model ? data.model : 'la IA local') +
      '. Puede equivocarse: confírmalo ejecutando los casos de prueba.'));
    return fragment;
  }
  async function review(container, {exerciseId, code, results}) {
    if (!container) return;
    container.hidden = false;
    if (!String(code || '').trim()) {
      container.replaceChildren(node('p', 'tutor-note is-error', 'Escribe tu código antes de pedir una revisión.'));
      return;
    }
    container.setAttribute('aria-busy', 'true');
    container.replaceChildren(node('p', 'tutor-note', 'Revisando tu código con la IA local… puede tardar unos segundos.'));
    try {
      const response = await post('/api/ai/review', {exerciseId, code, results: results || null});
      container.replaceChildren(reviewCard(await readJson(response) || {}));
    } catch (error) {
      const retry = button('btn', 'Reintentar');
      retry.onclick = () => review(container, {exerciseId, code, results});
      container.replaceChildren(node('p', 'tutor-note is-error', explain(error)), retry);
    } finally {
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
      if (!status || !status.ready) updateStatus();
      textarea.focus();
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
          sources.append(node('li', '', cite.titulo + (cite.capitulo ? ' · ' + cite.capitulo : '') + (cite.pagina ? (cite.formato === 'PDF' ? ' · pág. ' : ' · sección ') + cite.pagina : '')));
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

    async function ask(question, mode) {
      const current = activeContext();
      const body = {mode, message: question, history: core.history(messages)};
      if (current?.lessonId) body.lessonId = current.lessonId;
      if (current?.exerciseId) body.exerciseId = current.exerciseId;
      if (current && typeof current.code === 'function' && include.checked) body.code = String(current.code() || '').slice(0, 8000);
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
      try {
        const response = await post('/api/ai/chat', body, controller.signal);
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
            if (event?.type === 'meta') entry.citations = event.citations;
            if (event?.type === 'error') throw Object.assign(Error(event.message), {status: 502, data: {error: event.message}});
            if (event?.type === 'text') {
              entry.content += event.text;
              if (!frame) frame = requestAnimationFrame(paint);
            }
          }
        }
        if (frame) cancelAnimationFrame(frame);
        paint();
        if (!entry.content.trim()) throw Object.assign(Error('El modelo no devolvió texto. Vuelve a intentarlo.'), {status: 502, data: {error: 'vacío'}});
        messages.push(entry);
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
          retry.onclick = () => { view.item.previousElementSibling?.remove(); view.item.remove(); ask(question, mode); };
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

    ui = {open, hide, refreshContext, updateStatus};
    return ui;
  }

  window.RoadmapApp = window.RoadmapApp || {};
  window.RoadmapApp.tutor = {mount, setContext, review};
})();
