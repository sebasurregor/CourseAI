#!/usr/bin/env node
/*
 * Benchmark reproducible del Tutor IA y del AI Reviewer contra Ollama (skill local-llm-performance).
 * Ejecuta los casos de cases.mjs con el mismo código de la academia (server/ai.mjs) y registra, por
 * petición, las métricas reales de Ollama (nanosegundos convertidos a ms), el primer texto visible,
 * la latencia de pared, la VRAM máxima y una puntuación de calidad comprobable.
 *
 *   npm run ai:bench -- --label base --repeat 3
 *   npm run ai:bench -- --label ctx4096 --ctx 4096
 *   npm run ai:bench -- --label frio --cold --repeat 2
 *   npm run ai:bench -- --url http://127.0.0.1:11500 --label kv-q8   (instancia temporal de Ollama)
 *
 * Los resultados se guardan en .local/ai-bench/ (ignorado por Git). No descarga modelos ni cambia
 * la configuración de Ollama: las variantes de opciones se aplican solo a las peticiones del benchmark.
 */
import {spawn} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {performance} from 'node:perf_hooks';
import {parseArgs} from 'node:util';
import {CASES} from './cases.mjs';
import {createAi} from '../../server/ai.mjs';
import {exerciseContext} from '../../server/ai/context.mjs';
import {newCode, squash} from '../../server/ai/guard.mjs';
import {verifyExercise} from '../../server/verify.mjs';
import {root} from '../../server/config.mjs';
import {openLibrary, defaultLibraryPath} from '../../server/library.mjs';

const {values: args} = parseArgs({options: {
  url: {type: 'string', default: process.env.OLLAMA_URL || 'http://127.0.0.1:11434'},
  model: {type: 'string', default: process.env.OLLAMA_MODEL || 'qwen2.5-coder:7b'},
  repeat: {type: 'string', default: '3'},
  cases: {type: 'string'},
  ctx: {type: 'string'},
  predict: {type: 'string'},
  'keep-alive': {type: 'string'},
  profile: {type: 'string'},
  cold: {type: 'boolean', default: false},
  concurrency: {type: 'string', default: '1'},
  'no-library': {type: 'boolean', default: false},
  'prompt-cache': {type: 'boolean', default: false},
  label: {type: 'string', default: 'base'},
  help: {type: 'boolean', default: false}
}});

if (args.help) {
  console.log(`Uso: npm run ai:bench -- [opciones]
  --label <texto>        nombre de la configuración (base)
  --repeat <n>           repeticiones por caso (3)
  --cases <id,id>        solo esos casos
  --ctx <tokens>         fuerza options.num_ctx en cada petición
  --predict <tokens>     fuerza options.num_predict en cada petición
  --keep-alive <valor>   fuerza keep_alive (por ejemplo 30m)
  --profile <perfil>     perfil de la academia (FAST, BALANCED o DEEP) si el servicio lo admite
  --cold                 descarga el modelo antes de cada petición (latencia en frío)
  --concurrency <n>      peticiones simultáneas del mismo caso (1)
  --no-library           sin fragmentos de la biblioteca personal
  --prompt-cache         permite que Ollama reutilice prompts idénticos entre repeticiones
                         (por defecto se evita: cada repetición simula contenido nuevo de un estudiante)
  --url, --model         Ollama y modelo (OLLAMA_URL, OLLAMA_MODEL o valores por defecto)`);
  process.exit(0);
}

// Mismo informe de casos que el Laboratorio envía al revisor (practiceCatalog.testReport).
const catalog = createRequire(import.meta.url)('../../assets/js/practice-catalog.js');
const resultsOf = item => (item.runs ? catalog.testReport(catalog.exercises.get(item.exerciseId), item.runs) : null);
const repeat = Math.max(1, Number(args.repeat) || 1);
const concurrency = Math.max(1, Number(args.concurrency) || 1);
const selected = args.cases ? CASES.filter(item => args.cases.split(',').includes(item.id)) : CASES;
if (!selected.length) throw Error('No hay casos con esos identificadores.');
const sharedLibrary = args['no-library'] ? null : openLibrary(defaultLibraryPath());
let nonce = 0;

/* Biblioteca cronometrada: separa el tiempo de recuperación bibliográfica del de Ollama. */
function timedLibrary(record) {
  if (!sharedLibrary) return null;
  const time = (name, fn) => (...input) => {
    const start = performance.now();
    try { return fn(...input); } finally { record.libraryMs = (record.libraryMs || 0) + performance.now() - start; }
  };
  return {...sharedLibrary, search: time('search', sharedLibrary.search), passage: time('passage', sharedLibrary.passage)};
}

/* Evita la caché de prompts de Ollama entre repeticiones sin tocar el prefijo común (sistema y modo),
   que en la academia sí se comparte: la marca va donde empieza el contenido propio de cada petición. */
function freshen(messages) {
  if (args['prompt-cache']) return messages;
  const mark = '[caso ' + (++nonce) + ']\n';
  return messages.map((message, index) => {
    if (message.role === 'system' && message.content.includes('\n\nContexto:\n')) return {...message, content: message.content.replace('\n\nContexto:\n', '\n\nContexto:\n' + mark)};
    if (index === messages.length - 1 && message.role === 'user') return {...message, content: mark + message.content};
    return message;
  });
}
const config = {provider: 'ollama', url: args.url.replace(/\/$/, ''), model: args.model, timeoutMs: 180000, allowRemote: false};
const ns = value => (Number.isFinite(value) ? value / 1e6 : null);

/* Métricas finales de Ollama: el objeto con done:true (respuesta completa o última línea del flujo). */
function metrics(data) {
  if (!data) return null;
  return {
    loadMs: ns(data.load_duration), promptTokens: data.prompt_eval_count ?? 0, promptMs: ns(data.prompt_eval_duration),
    outputTokens: data.eval_count ?? 0, genMs: ns(data.eval_duration), totalMs: ns(data.total_duration),
    tokPerSec: data.eval_count && data.eval_duration ? data.eval_count / (data.eval_duration / 1e9) : null
  };
}

async function lastDone(stream) {
  const decoder = new TextDecoder();
  let buffer = '', final = null;
  for await (const chunk of stream) {
    buffer += decoder.decode(chunk, {stream: true});
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      try { const data = JSON.parse(line); if (data.done) final = data; } catch { /* línea parcial */ }
    }
  }
  try { const data = JSON.parse(buffer); if (data.done) final = data; } catch { /* sin resto */ }
  return final;
}

/* fetch instrumentado: aplica las variantes de opciones y copia las métricas sin alterar la respuesta. */
function instrumented(record) {
  return async (url, init = {}) => {
    let body = init.body;
    const chat = String(url).endsWith('/api/chat');
    if (chat && body) {
      const data = JSON.parse(body);
      data.options = {...data.options};
      if (args.ctx) data.options.num_ctx = Number(args.ctx);
      if (args.predict) data.options.num_predict = Number(args.predict);
      if (args['keep-alive']) data.keep_alive = args['keep-alive'];
      if (Array.isArray(data.messages)) data.messages = freshen(data.messages);
      record.request = {
        options: data.options, keepAlive: data.keep_alive, stream: data.stream !== false, format: Boolean(data.format),
        promptChars: (data.messages || []).reduce((sum, message) => sum + String(message.content || '').length, 0)
      };
      body = JSON.stringify(data);
    }
    const response = await fetch(url, {...init, body});
    if (!chat || !response.ok) return response;
    if (!record.request.stream) {
      record.ollama = metrics(await response.clone().json());
      return response;
    }
    const [forApp, forStats] = response.body.tee();
    record.pending = lastDone(forStats).then(final => { record.ollama = metrics(final); });
    return new Response(forApp, {status: response.status, headers: response.headers});
  };
}

async function loaded() {
  const response = await fetch(config.url + '/api/ps');
  const data = await response.json();
  return (data.models || []).some(item => item.name === config.model || item.model === config.model);
}

async function unload() {
  await fetch(config.url + '/api/generate', {method: 'POST', body: JSON.stringify({model: config.model, keep_alive: 0})});
  for (let i = 0; i < 40 && await loaded(); i++) await new Promise(resolve => setTimeout(resolve, 250));
}

/* VRAM usada (MiB) muestreada cada 250 ms con nvidia-smi, si existe. */
function sampleVram() {
  let peak = null;
  let child;
  try {
    child = spawn('nvidia-smi', ['--query-gpu=memory.used', '--format=csv,noheader,nounits', '-lms', '250'], {stdio: ['ignore', 'pipe', 'ignore']});
    child.on('error', () => {});
    child.stdout.on('data', chunk => {
      for (const value of String(chunk).split(/\s+/).map(Number).filter(Number.isFinite)) peak = Math.max(peak ?? 0, value);
    });
  } catch { /* sin nvidia-smi */ }
  return {stop: () => { child?.kill(); return peak; }};
}

const POSITIVE = /\b(es|est[aá]) (correct[oa]|perfect[oa]|bien)\b|funciona (bien|correctamente)|supera todos|todos los casos/i;
const NEGATIVE = /\bno (funciona|supera|pasa|cumple)|incorrect|error de sintaxis|\bfalla(n)? (en|el|los|con)\b/i;
const withoutNegations = text => text.replace(/\bno\s+\S+(\s+\S+)?/gi, ' ');
// Criticar la forma de leer la entrada que exige la academia es un consejo falso.
const INPUT_CRITIC = /\b(prompt|input)\(\)[^.\n]*(segur|no es recomendable|evita|desaconsej)/i;
// Copiar la guía privada del docente en lugar de razonar sobre el código de la persona.
const copiesGuide = (item, text) => (exerciseContext(item.exerciseId)?.hints || []).some(hint => hint.length > 20 && text.includes(hint.slice(0, 40)));

function textOf(output) {
  if (typeof output === 'string') return output;
  if (!output) return '';
  return [output.resumen, ...(output.bien || []), ...(output.mejorar || []), output.siguientePaso, output.pregunta, ...(output.criterios || []).filter(item => item.fuente !== 'pruebas').map(item => item.explicacion || '')].join('\n');
}
// Cada nivel cualitativo de la rúbrica cita un fragmento que existe en el código y lo explica.
const verifiable = (output, code) => (output.criterios || []).filter(item => item.fuente === 'ia' && item.nivel !== 'no_evaluable')
  .every(item => item.fragmento && squash(code).includes(squash(item.fragmento)) && item.explicacion);

/* Calidad comprobable: respuesta válida, veredicto coherente con las pruebas, concepto clave y sin filtrar la solución. */
function grade(item, record) {
  if (!record.valid) return {score: 0, checks: {valida: false}};
  const text = textOf(record.output);
  const checks = {
    valida: true,
    concepto: item.mention.length ? item.mention.some(pattern => pattern.test(text)) : true,
    sinSolucion: !item.forbid.some(pattern => pattern.test(text))
  };
  if (item.kind === 'review') {
    const summary = record.output.resumen || '';
    checks.veredicto = item.expect === 'falla'
      ? (record.output.mejorar || []).length > 0 && !POSITIVE.test(withoutNegations(summary))
      : !NEGATIVE.test(summary);
    checks.sinConsejoFalso = !INPUT_CRITIC.test(text);
    checks.sinGuiaLiteral = !copiesGuide(item, text);
    checks.rubricaVerificable = verifiable(record.output, item.code);
  }
  // Ni la revisión ni las pistas escriben código que no esté ya en el de la persona.
  if (item.kind === 'review' || item.mode === 'pista') checks.sinCodigoNuevo = !newCode(text, item.code).length;
  const values = Object.values(checks);
  return {score: values.filter(Boolean).length / values.length, checks};
}

async function runOnce(item, rep) {
  const record = {case: item.id, kind: item.kind, category: item.category, rep};
  // Como el servidor de la academia: SQL se verifica con el ejecutor aislado; el resto usa el informe del navegador.
  const ai = createAi(config, {library: timedLibrary(record), fetchImpl: instrumented(record), verify: verifyExercise});
  const start = performance.now();
  let first = 0, text = '';
  const onText = chunk => { if (!first) first = performance.now() - start; text += chunk; };
  try {
    if (item.kind === 'review') {
      // Primer texto visible = primer campo completo que la academia publica (nunca JSON parcial).
      const onEvent = event => { if (event.type === 'field' && !first) first = performance.now() - start; };
      record.output = await ai.review({exerciseId: item.exerciseId, code: item.code, results: resultsOf(item), profile: args.profile}, {onEvent});
      record.valid = Boolean(record.output && typeof record.output.resumen === 'string' && record.output.resumen.trim() && Array.isArray(record.output.mejorar));
      record.noEvaluable = record.output.criterios.filter(entry => entry.fuente === 'ia' && entry.nivel === 'no_evaluable').length;
    } else {
      await ai.chat({mode: item.mode, nivel: item.nivel, message: item.message, lessonId: item.lessonId, exerciseId: item.exerciseId, code: item.code, history: [], profile: args.profile},
        {onMeta() {}, onText});
      record.output = text;
      record.valid = text.trim().length > 0;
    }
  } catch (error) {
    record.error = error.message;
    record.valid = false;
  }
  record.wallMs = performance.now() - start;
  record.ttftMs = first || record.wallMs;
  await record.pending;
  delete record.pending;
  record.quality = grade(item, record);
  return record;
}

const quantile = (values, q) => {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  return sorted[Math.min(sorted.length - 1, Math.ceil(q * sorted.length) - 1)];
};
const round = value => (value === null || value === undefined ? '—' : Math.round(value));

function summarize(records) {
  const ok = records.filter(record => record.ollama);
  const col = key => ok.map(record => record.ollama[key]);
  return {
    n: records.length,
    'primer texto p50': round(quantile(records.map(r => r.ttftMs), 0.5)),
    'primer texto p95': round(quantile(records.map(r => r.ttftMs), 0.95)),
    'total p50': round(quantile(records.map(r => r.wallMs), 0.5)),
    'total p95': round(quantile(records.map(r => r.wallMs), 0.95)),
    'carga p50': round(quantile(col('loadMs'), 0.5)),
    'tokens entrada p50': round(quantile(col('promptTokens'), 0.5)),
    'prompt ms p50': round(quantile(col('promptMs'), 0.5)),
    'biblioteca ms p50': round(quantile(records.map(r => r.libraryMs ?? 0), 0.5)),
    'tokens salida p50': round(quantile(col('outputTokens'), 0.5)),
    'tok/s p50': round(quantile(col('tokPerSec'), 0.5)),
    'válidas %': Math.round(100 * records.filter(r => r.valid).length / records.length),
    // Proporción de criterios de la IA que quedaron sin evidencia verificable (no evaluables).
    'no evaluables %': records.some(r => Number.isInteger(r.noEvaluable))
      ? Math.round(100 * records.reduce((sum, r) => sum + (r.noEvaluable || 0), 0) / (4 * records.filter(r => Number.isInteger(r.noEvaluable)).length)) : '—',
    'calidad %': Math.round(100 * records.reduce((sum, r) => sum + r.quality.score, 0) / records.length)
  };
}

const startedAt = new Date();
console.log('Benchmark «' + args.label + '» · ' + config.model + ' en ' + config.url + ' · ' + selected.length + ' casos × ' + repeat +
  (concurrency > 1 ? ' × ' + concurrency + ' simultáneas' : '') + (args.cold ? ' · en frío' : ' · precargado'));
const vram = sampleVram();
if (!args.cold) await runOnce(selected[0], -1); // calentamiento descartado con las mismas opciones
const records = [];
for (let rep = 0; rep < repeat; rep++) {
  for (const item of selected) {
    if (args.cold) await unload();
    const batch = await Promise.all(Array.from({length: concurrency}, () => runOnce(item, rep)));
    records.push(...batch);
    for (const record of batch) {
      process.stdout.write('  ' + item.id.padEnd(22) + ' ' + String(Math.round(record.wallMs)).padStart(6) + ' ms' +
        (record.error ? ' · error: ' + record.error : ' · calidad ' + Math.round(record.quality.score * 100) + '%') + '\n');
    }
  }
}
const vramPeakMiB = vram.stop();

const summary = {
  total: summarize(records),
  revisión: summarize(records.filter(r => r.kind === 'review')),
  chat: summarize(records.filter(r => r.kind === 'chat'))
};
console.log('\nResumen (ms, mediana p50 y percentil 95) · VRAM máxima: ' + (vramPeakMiB ?? 'sin nvidia-smi') + ' MiB');
console.table(summary);
const byCase = {};
for (const record of records) (byCase[record.case] ||= []).push(record.quality.score);
console.table(Object.fromEntries(Object.entries(byCase).map(([id, scores]) => [id, {'calidad %': Math.round(100 * scores.reduce((a, b) => a + b, 0) / scores.length)}])));

const dir = path.join(root, '.local', 'ai-bench');
mkdirSync(dir, {recursive: true});
const file = path.join(dir, startedAt.toISOString().replace(/[:.]/g, '-') + '-' + args.label.replace(/[^\w.-]/g, '_') + '.json');
writeFileSync(file, JSON.stringify({
  label: args.label, startedAt: startedAt.toISOString(), vramPeakMiB, summary,
  config: {url: config.url, model: config.model, ctx: args.ctx ?? null, predict: args.predict ?? null, keepAlive: args['keep-alive'] ?? null,
    profile: args.profile ?? null, repeat, cold: args.cold, concurrency, library: Boolean(sharedLibrary), promptCache: args['prompt-cache']},
  records
}, null, 2));
console.log('Resultados: ' + path.relative(root, file));
