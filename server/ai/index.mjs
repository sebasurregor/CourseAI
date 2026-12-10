/*
 * Servicio de IA de la academia: Tutor (chat) y AI Reviewer sobre un proveedor intercambiable.
 *   - Perfiles automáticos FAST, BALANCED y DEEP con el mismo modelo y la misma ventana de contexto.
 *   - Streaming: el chat emite texto y la revisión emite cada campo cuando está completo; la rúbrica
 *     solo se publica tras validar la respuesta entera.
 *   - Caché de evaluaciones idénticas por persona, unión de peticiones idénticas en curso, una petición
 *     activa por persona y tipo, cola acotada y precarga del modelo.
 *   - Las pistas se envían completas tras retirar cualquier código nuevo (guard.mjs): un nivel de pista
 *     nunca escribe la expresión exacta.
 *   - verify (opcional): verificación independiente del servidor; si no existe o no aplica, la revisión
 *     usa los resultados del navegador marcados como formativos.
 *   - analyzer (opcional): análisis estático del servidor sin ejecutar el código (server/analysis). Se
 *     publica antes que la IA (evento «static») y sigue visible aunque el modelo no responda.
 */
import {createHash} from 'node:crypto';
import {AI_LIMITS, MODES, buildChat as composeChat, clip, exerciseContext} from './context.mjs';
import {guardHint} from './guard.mjs';
import {createOllamaProvider} from './ollama.mjs';
import {PROFILES, pickProfile} from './profiles.mjs';
import {REVIEW_SCHEMA, RUBRIC_VERSION, TEXT_FIELDS, createFieldReader, finalizeReview, objectiveResults, reviewLinks, reviewMessages, staticSummary} from './review.mjs';
import {createCache, createScheduler, createSlots} from './scheduler.mjs';

export {AI_LIMITS, MODES, PROFILES};
export const PROMPT_VERSION = 'prompt-6';

const PUBLIC_FIELD = Object.freeze({resumen: 'resumen', bien: 'bien', mejorar: 'mejorar', siguiente_paso: 'siguientePaso', pregunta: 'pregunta'});
const badRequest = message => Object.assign(Error(message), {status: 400});
const abortError = () => Object.assign(Error('Se canceló porque iniciaste otra consulta.'), {name: 'AbortError'});

export function createAi(config, {library = null, fetchImpl = fetch, verify = null, analyzer = null} = {}) {
  const enabled = config.provider === 'ollama';
  const provider = createOllamaProvider(config, {fetchImpl});
  const scheduler = createScheduler({concurrency: config.concurrency ?? 2, maxQueue: config.maxQueue ?? 8});
  const slots = createSlots();
  const cache = createCache({max: 300});
  const running = new Map();
  let preloading = null;
  let lastReady = 0;

  async function status() {
    const base = {enabled, provider: provider.id, model: config.model, keepAlive: provider.keepAlive, queue: scheduler.stats()};
    if (!enabled) return {...base, reachable: false, installed: false, loaded: false};
    return {...base, ...(await provider.status())};
  }

  /* Precarga al abrir el Laboratorio o el Tutor; las llamadas seguidas se unifican. */
  function preload() {
    if (!enabled) return Promise.resolve({loaded: false});
    if (preloading) return preloading;
    if (Date.now() - lastReady < 60000) return Promise.resolve({loaded: true, skipped: true});
    preloading = provider.preload().then(result => {
      lastReady = Date.now();
      return result;
    }).finally(() => { preloading = null; });
    return preloading;
  }

  function buildChat(input = {}) {
    const profile = pickProfile({task: 'chat', mode: input.mode, code: input.code, requested: input.profile});
    return {...composeChat(input, profile, library), profile};
  }

  /* prepared: el resultado de buildChat ya validado por la ruta (evita repetir la búsqueda en la biblioteca). */
  async function chat(input, {signal, user = 'local', prepared, onMeta = () => {}, onText = () => {}, onQueue} = {}) {
    const {messages, citations, profile} = prepared || buildChat(input || {});
    const mine = new AbortController();
    const release = slots.claim('chat:' + user, mine);
    const linked = AbortSignal.any([signal, mine.signal].filter(Boolean));
    try {
      onMeta({citations, model: config.model, profile: profile.id});
      // Las pistas son breves: se retienen hasta comprobar que no escriben la corrección.
      const hint = input?.mode === 'pista';
      let held = '';
      const generation = await scheduler.run(() => provider.generate({messages, profile, signal: linked, onText: hint ? text => { held += text; } : onText}), {signal: linked, onQueue});
      if (hint) onText(guardHint(held, input.code, Math.min(3, Math.max(1, Math.trunc(Number(input.nivel)) || 1))));
      lastReady = Date.now();
      return {profile: profile.id, truncated: generation.doneReason === 'length', metrics: generation.metrics};
    } finally {
      release();
    }
  }

  /* Una generación compartida por todas las peticiones idénticas en curso. */
  function startReview({key, exercise, code, objective, analysis, profile}) {
    const job = {controller: new AbortController(), subscribers: 0, fields: [], listeners: new Set()};
    const emit = event => {
      if (event.type === 'field') job.fields.push(event);
      for (const listener of job.listeners) listener(event);
    };
    const read = createFieldReader(objective, (name, value) => emit({type: 'field', name: PUBLIC_FIELD[name], value}), code, analysis);
    job.promise = scheduler.run(() => provider.generate({
      messages: reviewMessages({exercise, code, objective, analysis}), profile, temperature: 0.1, format: REVIEW_SCHEMA, signal: job.controller.signal, onText: read
    }), {signal: job.controller.signal, onQueue: position => emit({type: 'queue', position})}).then(generation => {
      lastReady = Date.now();
      const review = {...finalizeReview(generation, objective, code, analysis, exercise.localPractice), estatico: staticSummary(analysis), enlaces: reviewLinks(exercise, library, objective),
        modelo: config.model, perfil: profile.id, rubrica: RUBRIC_VERSION};
      cache.set(key, review);
      return review;
    }).finally(() => running.delete(key));
    job.promise.catch(() => {});
    running.set(key, job);
    return job;
  }

  async function review(input, {signal, user = 'local', onEvent = () => {}} = {}) {
    const exercise = exerciseContext(input?.exerciseId);
    if (!exercise) throw badRequest('Ejercicio desconocido.');
    const code = clip(input?.code, AI_LIMITS.code);
    if (!code.trim()) throw badRequest('Escribe tu código antes de pedir una revisión.');
    // Resultado verificado por el servidor si puede obtenerlo; si no, el del navegador (formativo).
    const verified = verify ? await verify(exercise.id, code).catch(() => null) : null;
    const objective = verified ? objectiveResults(verified, 'servidor') : exercise.localPractice ? null : objectiveResults(input?.results);
    // Análisis estático: no ejecuta el código y no depende del modelo.
    const analysis = analyzer ? await analyzer.analyze({language: exercise.language, code, checks: exercise.checks}).catch(() => null) : null;
    const profile = pickProfile({task: 'review', code, requested: input?.profile});
    const key = createHash('sha256').update(JSON.stringify([user, exercise.id, code, objective, RUBRIC_VERSION, PROMPT_VERSION, config.model, profile.id,
      analysis ? analysis.herramientas.map(item => item.id + ':' + analysis.version) : null])).digest('hex');
    onEvent({type: 'meta', model: config.model, profile: profile.id, objective: objective && {passed: objective.passed, total: objective.total, origen: objective.origen}});
    if (analysis) onEvent({type: 'static', estatico: staticSummary(analysis)});

    const cached = cache.get(key);
    if (cached) {
      for (const name of TEXT_FIELDS) onEvent({type: 'field', name: PUBLIC_FIELD[name], value: cached[PUBLIC_FIELD[name]]});
      onEvent({type: 'result', review: cached, cached: true});
      return cached;
    }

    // Sin esperas hasta unirse al trabajo: así una repetición inmediata no lo cancela.
    const mine = new AbortController();
    const release = slots.claim('review:' + user, mine);
    const linked = AbortSignal.any([signal, mine.signal].filter(Boolean));
    const job = running.get(key) || startReview({key, exercise, code, objective, analysis, profile});
    job.subscribers++;
    for (const event of job.fields) onEvent(event);
    job.listeners.add(onEvent);
    try {
      const result = await new Promise((resolve, reject) => {
        const stop = () => reject(abortError());
        if (linked.aborted) return stop();
        linked.addEventListener('abort', stop, {once: true});
        job.promise.then(resolve, reject).finally(() => linked.removeEventListener('abort', stop));
      });
      onEvent({type: 'result', review: result, cached: false});
      return result;
    } finally {
      job.listeners.delete(onEvent);
      job.subscribers--;
      // Si ya nadie espera esta revisión, se cancela para liberar la GPU.
      if (!job.subscribers && running.get(key) === job) job.controller.abort();
      release();
    }
  }

  return {
    enabled, status, preload, chat, review, buildChat,
    saturated: () => scheduler.full(),
    stats: () => ({...scheduler.stats(), cached: cache.size, running: running.size})
  };
}
