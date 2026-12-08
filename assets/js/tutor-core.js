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
        pagina: Number.isInteger(item.pagina) && item.pagina > 0 ? item.pagina : null, formato: item.formato === 'EPUB' ? 'EPUB' : 'PDF'}));
  }

  /* Cada línea del servidor es un evento; cualquier otra cosa se ignora (contenido no confiable). */
  function parseEvent(line) {
    let data;
    try { data = JSON.parse(line); } catch { return null; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    if (data.type === 'text' && typeof data.text === 'string') return {type: 'text', text: data.text};
    if (data.type === 'meta') return {type: 'meta', citations: citations(data.citations), model: short(data.model, 80)};
    if (data.type === 'done') return {type: 'done'};
    if (data.type === 'error') return {type: 'error', message: short(data.message, 300) || 'El tutor no pudo responder.'};
    return null;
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
    return {tone: 'ok', ready: true, label: 'Listo · ' + model, help: ''};
  }

  return {LIMIT, HISTORY, MODES, splitLines, parseEvent, history, inline, blocks, statusView};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = tutorCore;
