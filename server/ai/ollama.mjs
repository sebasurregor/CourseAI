/*
 * Proveedor Ollama. Habla solo con la URL configurada (127.0.0.1 por defecto) y expone la interfaz
 * común de proveedores: status, preload y generate. Otro proveedor (por ejemplo, uno remoto aprobado
 * más adelante) implementa las mismas tres funciones sin cambiar el tutor ni el revisor.
 *   generate: siempre en streaming; devuelve el texto completo, el motivo de fin y las métricas.
 *   El razonamiento interno de modelos con «thinking» nunca se devuelve al estudiante.
 */
import {CONTEXT_WINDOW} from './profiles.mjs';

const clip = (value, max) => String(value ?? '').slice(0, max);
const ms = value => (Number.isFinite(value) ? Math.round(value / 1e6) : null);
const MAX_TEXT = 16000;

function providerError(message, status = 502) {
  return Object.assign(Error(message), {status});
}

export function createOllamaProvider(config, {fetchImpl = fetch} = {}) {
  const keepAlive = config.keepAlive || '30m';
  let capabilities = null;

  const wanted = () => (config.model.includes(':') ? config.model : config.model + ':latest');
  const matches = name => name === config.model || name === wanted();

  async function getJson(path, timeoutMs = 2500) {
    const response = await fetchImpl(config.url + path, {signal: AbortSignal.timeout(timeoutMs)});
    if (!response.ok) throw Error('HTTP ' + response.status);
    return response.json();
  }

  async function post(path, body, signal) {
    let response;
    try {
      response = await fetchImpl(config.url + path, {
        method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body),
        signal: AbortSignal.any([signal, AbortSignal.timeout(config.timeoutMs)].filter(Boolean))
      });
    } catch (error) {
      if (error?.name === 'AbortError' || error?.name === 'TimeoutError') throw error;
      throw Object.assign(providerError('No se pudo conectar con Ollama en ' + config.url + '. Ábrelo (o ejecuta «ollama serve») y vuelve a intentarlo.'), {cause: error});
    }
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      if (response.status === 404) throw providerError('El modelo «' + config.model + '» no está instalado en Ollama. Ejecuta: ollama pull ' + config.model);
      if (response.status === 503) throw Object.assign(providerError('Ollama tiene demasiadas peticiones en cola. Inténtalo en unos segundos.', 503), {retryAfter: 5});
      throw providerError('Ollama respondió con un error (' + response.status + '). ' + clip(detail, 200));
    }
    return response;
  }

  /* Disponibilidad: instalado, accesible y si el modelo ya está en memoria (respuesta sin carga). */
  async function status() {
    try {
      const [tags, ps] = await Promise.all([getJson('/api/tags'), getJson('/api/ps').catch(() => ({models: []}))]);
      const models = (tags.models || []).map(model => model.name);
      const loaded = (ps.models || []).find(model => matches(model.name) || matches(model.model));
      return {reachable: true, installed: models.some(matches), loaded: Boolean(loaded), models: models.slice(0, 20)};
    } catch {
      return {reachable: false, installed: false, loaded: false, models: []};
    }
  }

  /* Capacidades del modelo (por ejemplo, «thinking»), consultadas una vez. */
  async function supports(capability) {
    if (!capabilities) {
      try {
        const response = await post('/api/show', {model: config.model});
        capabilities = (await response.json()).capabilities || [];
      } catch {
        return false;
      }
    }
    return capabilities.includes(capability);
  }

  /* Carga el modelo en memoria sin generar texto. Usa la misma ventana de contexto que las respuestas:
     con otro num_ctx, Ollama recargaría el modelo en la primera consulta real. */
  async function preload(signal) {
    const started = performance.now();
    const response = await post('/api/chat', {model: config.model, messages: [], keep_alive: keepAlive, options: {num_ctx: CONTEXT_WINDOW}}, signal);
    const data = await response.json().catch(() => ({}));
    return {loaded: true, loadMs: ms(data.load_duration) ?? Math.round(performance.now() - started)};
  }

  async function generate({messages, profile, temperature = 0.3, format, signal, onText = () => {}}) {
    const body = {
      model: config.model, messages, stream: true, keep_alive: keepAlive,
      options: {num_ctx: CONTEXT_WINDOW, num_predict: profile.numPredict, temperature}
    };
    if (format) body.format = format;
    if (await supports('thinking')) body.think = false;
    const response = await post('/api/chat', body, signal);
    const decoder = new TextDecoder();
    let buffer = '';
    let text = '';
    let done = null;
    const handle = line => {
      if (!line.trim()) return;
      let data;
      try { data = JSON.parse(line); } catch { return; }
      if (data.error) throw providerError('Ollama: ' + clip(data.error, 200));
      const chunk = data.message?.content || '';
      if (chunk && text.length < MAX_TEXT) {
        text += chunk;
        onText(chunk);
      }
      if (data.done) done = data;
    };
    for await (const piece of response.body) {
      buffer += decoder.decode(piece, {stream: true});
      let newline;
      while ((newline = buffer.indexOf('\n')) >= 0) {
        handle(buffer.slice(0, newline));
        buffer = buffer.slice(newline + 1);
      }
      if (done) break;
    }
    if (!done && buffer) handle(buffer);
    return {
      text,
      doneReason: text.length >= MAX_TEXT ? 'length' : done?.done_reason || (done ? 'stop' : 'incomplete'),
      metrics: done ? {loadMs: ms(done.load_duration), promptTokens: done.prompt_eval_count ?? 0, promptMs: ms(done.prompt_eval_duration),
        outputTokens: done.eval_count ?? 0, generationMs: ms(done.eval_duration), totalMs: ms(done.total_duration)} : null
    };
  }

  return {id: 'ollama', model: config.model, keepAlive, status, preload, generate};
}
