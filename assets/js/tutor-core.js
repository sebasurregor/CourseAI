/* Reglas puras del tutor con IA (sin DOM): modos, límites, lectura del flujo NDJSON de
   /api/ai/chat, historial breve y un Markdown mínimo convertido en bloques que tutor.js pinta con
   textContent (nunca innerHTML). La conversación solo vive en memoria: no se guarda. */
const tutorCore = (() => {
  const LIMIT = 1200;
  const HISTORY = 6;
  const MODES = Object.freeze([
    {id: 'recordar', label: 'No me acuerdo', placeholder: 'Por ejemplo: no recuerdo qué hace elif'},
    {id: 'explicar', label: 'Explícamelo', placeholder: 'Por ejemplo: ¿qué es una variable?'},
    {id: 'pista', label: 'Dame una pista', placeholder: 'Cuéntame en qué parte del ejercicio te atascaste'},
    {id: 'razonamiento', label: 'Revisa mi idea', placeholder: 'Escribe cómo piensas resolverlo, paso a paso'},
    {id: 'error', label: 'Entiende un error', placeholder: 'Pega aquí el mensaje de error'},
    {id: 'preguntas', label: 'Pregúntame', placeholder: 'Por ejemplo: hazme una pregunta sobre condicionales'}
  ]);

  /* Separa las líneas completas del resto pendiente del flujo. */
  function splitLines(buffer) {
    const parts = String(buffer).split('\n');
    const rest = parts.pop();
    return {lines: parts.map(line => line.trim()).filter(Boolean), rest};
  }

  const short = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');
  function citations(list) {
    return (Array.isArray(list) ? list : []).filter(item => item && typeof item.titulo === 'string' && item.titulo.trim()).slice(0, 5)
      .map(item => ({titulo: short(item.titulo, 200), autor: short(item.autor, 120), capitulo: short(item.capitulo, 160),
        pagina: Number.isInteger(item.pagina) && item.pagina > 0 ? item.pagina : null, formato: ['EPUB', 'IPYNB'].includes(item.formato) ? item.formato : 'PDF',
        ...(typeof item.licencia === 'string' && item.licencia.trim() ? {licencia: short(item.licencia, 120)} : {})}));
  }

  const LEVELS = Object.freeze({
    cumple: {label: 'Cumple', mark: '✓'}, mejorable: {label: 'Mejorable', mark: '◐'},
    no_cumple: {label: 'No cumple', mark: '✗'}, no_evaluable: {label: 'No evaluable', mark: '–'}
  });
  const PROFILES = Object.freeze({fast: 'rápido', balanced: 'equilibrado', deep: 'a fondo'});
  const FIELDS = Object.freeze(['resumen', 'bien', 'mejorar', 'siguientePaso', 'pregunta']);
  const texts = (value, max = 400, limit = 3) => (Array.isArray(value) ? value : []).filter(item => typeof item === 'string' && item.trim()).slice(0, limit).map(item => item.slice(0, max));
  const count = value => (Number.isInteger(value) && value >= 0 && value <= 200 ? value : null);

  /* Origen de los resultados de las pruebas: el navegador (formativo, modificable) o el servidor (verificado). */
  const ORIGINS = Object.freeze({
    navegador: {label: 'comprobación en tu navegador', help: 'Formativa: los resultados del navegador pueden modificarse, así que no son una certificación.'},
    servidor: {label: 'verificado por el servidor', help: 'El servidor ejecutó tu código con los casos del ejercicio en un entorno aislado.'}
  });
  function objective(value) {
    if (!value || typeof value !== 'object') return null;
    const passed = count(value.passed), total = count(value.total);
    if (passed === null || !total || passed > total) return null;
    return {passed, total, origen: value.origen === 'servidor' ? 'servidor' : 'navegador'};
  }
  /* Fuente de cada criterio: las pruebas, una herramienta de análisis estático o la interpretación de la IA. */
  const SOURCES = Object.freeze({pruebas: 'Pruebas', estatico: 'Herramienta', ia: 'IA'});
  const NEXT = Object.freeze(['editor', 'leccion', 'ejercicio']);
  const SEVERITIES = Object.freeze(['error', 'aviso', 'estilo']);
  const line = value => (Number.isInteger(value) && value > 0 && value < 10000 ? value : null);
  const slug = value => (typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,59}$/.test(value) ? value : '');
  const finding = item => ({regla: short(item.regla, 40), categoria: short(item.categoria, 30), severidad: SEVERITIES.includes(item.severidad) ? item.severidad : 'estilo',
    linea: line(item.linea), fragmento: short(item.fragmento, 120), mensaje: short(item.mensaje, 300), herramienta: item.herramienta === 'ruff' ? 'ruff' : 'ast'});
  /* Resumen del análisis estático que calculó el servidor, validado como cualquier dato recibido. */
  function staticView(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const list = (items, max) => (Array.isArray(items) ? items : []).filter(item => item && typeof item.mensaje === 'string').slice(0, max);
    const syntax = value.sintaxis && typeof value.sintaxis === 'object' ? value.sintaxis : {};
    return {
      herramientas: (Array.isArray(value.herramientas) ? value.herramientas : []).filter(item => item && typeof item.nombre === 'string').slice(0, 3)
        .map(item => ({id: short(item.id, 20), nombre: short(item.nombre, 40), version: short(item.version, 40)})),
      sintaxis: syntax.ok === false ? {ok: false, linea: line(syntax.linea), explicacion: short(syntax.explicacion, 160)} : {ok: true},
      errores: list(value.errores, 5).map(finding),
      convenciones: list(value.convenciones, 6).map(finding),
      requisitos: list(value.requisitos, 6).map(item => ({cumple: item.cumple === true, linea: line(item.linea), mensaje: short(item.mensaje, 200)}))
    };
  }
  /* Puntuación sobre los criterios con evidencia (cumple 1, mejorable ½, no cumple 0) y cobertura de la
     rúbrica. Los criterios no evaluables no cuentan: no se inventa una nota para ellos. */
  function score(criterios) {
    const POINTS = {cumple: 1, mejorable: 0.5, no_cumple: 0};
    const list = Array.isArray(criterios) ? criterios : [];
    const evaluated = list.filter(item => Object.hasOwn(POINTS, item?.nivel));
    return {
      evaluados: evaluated.length, total: list.length,
      cobertura: list.length ? Math.round(100 * evaluated.length / list.length) : 0,
      puntos: evaluated.length ? Math.round(100 * evaluated.reduce((sum, item) => sum + POINTS[item.nivel], 0) / evaluated.length) : null
    };
  }
  function fieldValue(name, value) {
    return name === 'bien' || name === 'mejorar' ? texts(value) : short(value, 500);
  }
  /* Revisión completa recibida del servidor, validada campo a campo. */
  function review(data) {
    const value = data && typeof data === 'object' ? data : {};
    const links = value.enlaces && typeof value.enlaces === 'object' ? value.enlaces : {};
    return {
      resumen: short(value.resumen, 500), bien: texts(value.bien), mejorar: texts(value.mejorar),
      siguientePaso: short(value.siguientePaso, 400), pregunta: short(value.pregunta, 300),
      criterios: (Array.isArray(value.criterios) ? value.criterios : []).filter(item => item && typeof item.id === 'string').slice(0, 6)
        .map(item => ({id: short(item.id, 40), etiqueta: short(item.etiqueta, 60) || short(item.id, 40), nivel: Object.hasOwn(LEVELS, item.nivel) ? item.nivel : 'no_evaluable',
          linea: Number.isInteger(item.linea) && item.linea > 0 && item.linea < 10000 ? item.linea : null, fragmento: short(item.fragmento, 160),
          explicacion: short(item.explicacion ?? item.evidencia, 240), fuente: Object.hasOwn(SOURCES, item.fuente) ? item.fuente : 'ia',
          herramienta: item.fuente === 'estatico' ? short(item.herramienta, 20) : '', convencion: item.fuente === 'estatico' && item.convencion === true,
          origen: item.fuente === 'pruebas' && Object.hasOwn(ORIGINS, item.origen) ? item.origen : null})),
      estatico: staticView(value.estatico),
      enlaces: {
        siguiente: links.siguiente && NEXT.includes(links.siguiente.tipo) && typeof links.siguiente.titulo === 'string'
          ? {tipo: links.siguiente.tipo, id: slug(links.siguiente.id), titulo: short(links.siguiente.titulo, 120), motivo: short(links.siguiente.motivo, 200)} : null,
        leccion: links.leccion && typeof links.leccion.titulo === 'string' ? {id: slug(links.leccion.id), titulo: short(links.leccion.titulo, 120)} : null,
        ejercicios: (Array.isArray(links.ejercicios) ? links.ejercicios : []).filter(item => item && typeof item.titulo === 'string').slice(0, 3)
          .map(item => ({id: slug(item.id), titulo: short(item.titulo, 120)})),
        referencias: (Array.isArray(links.referencias) ? links.referencias : []).filter(item => item && typeof item.titulo === 'string').slice(0, 3)
          .map(item => ({titulo: short(item.titulo, 200), autor: short(item.autor, 120), edicion: short(item.edicion, 80), donde: short(item.donde, 200),
            unidad: item.unidad === 'sección' ? 'sección' : 'página', pagina: line(item.pagina), impresa: line(item.impresa), licencia: short(item.licencia, 120)})),
        fuentes: citations(links.fuentes).slice(0, 3)
      },
      modelo: short(value.modelo, 80), perfil: Object.hasOwn(PROFILES, value.perfil) ? value.perfil : ''
    };
  }

  /* Cada línea del servidor es un evento; cualquier otra cosa se ignora (contenido no confiable). */
  function parseEvent(line) {
    let data;
    try { data = JSON.parse(line); } catch { return null; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    if (data.type === 'text' && typeof data.text === 'string') return {type: 'text', text: data.text};
    if (data.type === 'meta') {
      const event = {type: 'meta', citations: citations(data.citations), model: short(data.model, 80)};
      if (Object.hasOwn(PROFILES, data.profile)) event.profile = data.profile;
      if (data.objective !== undefined) event.objective = objective(data.objective);
      return event;
    }
    if (data.type === 'queue') return count(data.position) ? {type: 'queue', position: data.position} : null;
    if (data.type === 'field') return FIELDS.includes(data.name) ? {type: 'field', name: data.name, value: fieldValue(data.name, data.value)} : null;
    if (data.type === 'static') { const value = staticView(data.estatico); return value ? {type: 'static', estatico: value} : null; }
    if (data.type === 'result') return {type: 'result', review: review(data.review), cached: data.cached === true};
    if (data.type === 'done') return data.truncated === true ? {type: 'done', truncated: true} : {type: 'done'};
    if (data.type === 'error') return {type: 'error', message: short(data.message, 300) || 'El tutor no pudo responder.'};
    return null;
  }

  /* Escalera de pistas: cada petición de pista sobre el mismo ejercicio o lección sube un nivel (máximo 3). */
  function nextHintLevel(levels, key) {
    const next = Math.min(3, (levels.get(key) || 0) + 1);
    levels.set(key, next);
    return next;
  }

  /* Solo los últimos turnos completos viajan al servidor, recortados. */
  function history(messages) {
    return (Array.isArray(messages) ? messages : [])
      .filter(item => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string' && item.content.trim() && !item.error)
      .slice(-HISTORY).map(item => ({role: item.role, content: item.content.slice(0, 1500)}));
  }

  /* `código` y **negrita** dentro de una línea. */
  function inline(text) {
    const parts = [];
    const pattern = /`([^`\n]+)`|\*\*([^*\n]+)\*\*/g;
    let last = 0;
    let match;
    while ((match = pattern.exec(text))) {
      if (match.index > last) parts.push({text: text.slice(last, match.index)});
      parts.push(match[1] !== undefined ? {text: match[1], code: true} : {text: match[2], strong: true});
      last = pattern.lastIndex;
    }
    if (last < text.length) parts.push({text: text.slice(last)});
    return parts;
  }

  /* Bloques: párrafos, títulos, listas y código entre ```. Un bloque de código sin cerrar
     (respuesta aún llegando) se muestra igualmente como código. */
  function blocks(text) {
    const out = [];
    const lines = String(text).replace(/\r\n?/g, '\n').split('\n');
    let paragraph = [];
    let list = null;
    const flush = () => {
      if (paragraph.length) out.push({type: 'p', parts: inline(paragraph.join(' '))});
      paragraph = [];
      if (list) out.push(list);
      list = null;
    };
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const fence = /^\s*```\s*([\w+#.-]*)\s*$/.exec(line);
      if (fence) {
        flush();
        const code = [];
        i++;
        while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) code.push(lines[i++]);
        out.push({type: 'code', lang: fence[1] || '', text: code.join('\n')});
        continue;
      }
      if (!line.trim()) { flush(); continue; }
      const heading = /^\s*#{1,4}\s+(.*)$/.exec(line);
      if (heading) { flush(); out.push({type: 'h', parts: inline(heading[1])}); continue; }
      const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
      const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
      if (bullet || numbered) {
        const kind = bullet ? 'ul' : 'ol';
        if (paragraph.length) { out.push({type: 'p', parts: inline(paragraph.join(' '))}); paragraph = []; }
        if (!list || list.type !== kind) { if (list) out.push(list); list = {type: kind, items: []}; }
        list.items.push(inline((bullet || numbered)[1]));
        continue;
      }
      if (list && /^\s{2,}\S/.test(line)) {
        const items = list.items;
        items[items.length - 1] = items[items.length - 1].concat({text: ' '}, inline(line.trim()));
        continue;
      }
      if (list) { out.push(list); list = null; }
      paragraph.push(line.trim());
    }
    flush();
    return out;
  }

  /* Estado de /api/ai/status traducido a una etiqueta y a lo que la persona puede hacer. */
  function statusView(status) {
    if (!status || typeof status !== 'object') {
      return {tone: 'off', ready: false, label: 'Sin servidor', help: 'El tutor necesita el servidor local: ejecuta npm start y abre http://localhost:8787.'};
    }
    if (typeof status.error === 'string') return {tone: 'warn', ready: false, label: 'Sin acceso', help: short(status.error, 300)};
    const model = short(status.model, 80) || 'el modelo';
    if (!status.enabled) return {tone: 'off', ready: false, label: 'IA desactivada', help: 'Activa Ollama: en el archivo .env pon AI_PROVIDER=ollama y reinicia npm start. Guía: docs/CUENTAS_Y_OLLAMA.md.'};
    if (!status.reachable) return {tone: 'warn', ready: false, label: 'Ollama no responde', help: 'Abre la aplicación Ollama (o ejecuta «ollama serve») y pulsa Comprobar de nuevo.'};
    if (!status.installed) return {tone: 'warn', ready: false, label: 'Falta el modelo', help: 'Descarga el modelo con: ollama pull ' + model + ' y pulsa Comprobar de nuevo.'};
    // En reposo: funciona, pero la primera respuesta incluye unos segundos de carga del modelo.
    if (status.loaded === false) return {tone: 'ok', ready: true, idle: true, label: 'En reposo · ' + model, help: ''};
    return {tone: 'ok', ready: true, label: 'Listo · ' + model, help: ''};
  }

  return {LIMIT, HISTORY, MODES, LEVELS, PROFILES, ORIGINS, SOURCES, splitLines, parseEvent, review, objective, score, staticView, nextHintLevel, history, inline, blocks, statusView};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = tutorCore;
