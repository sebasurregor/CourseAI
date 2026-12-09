/*
 * Análisis estático del código del estudiante para el Reviewer, sin ejecutarlo.
 *   ast   python_static.py en un subproceso `python -I -X utf8`: el código llega por la entrada estándar y
 *         solo se analiza con ast y compile (nunca exec). Sin rutas ni argumentos del estudiante, con un
 *         entorno mínimo, carpeta temporal, tiempo límite y salida acotada.
 *   ruff  opcional: solo si RUFF_PATH apunta a un ejecutable que ya existe. Se lanza con --isolated (no lee
 *         configuración del disco) y el código por la entrada estándar. No se instala nada.
 * Si Python no está disponible, la revisión sigue sin análisis estático.
 */
import {spawn, spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import os from 'node:os';
import {fileURLToPath} from 'node:url';

const SCRIPT = fileURLToPath(new URL('./python_static.py', import.meta.url));
const MAX_CODE = 8000;
const MAX_OUTPUT = 256 * 1024;
const SEVERITY = Object.freeze({error: 0, aviso: 1, estilo: 2});

/* Entorno mínimo: sin credenciales ni variables del servidor. Windows necesita SYSTEMROOT para arrancar Python. */
function minimalEnv() {
  const env = {};
  for (const name of ['SYSTEMROOT', 'SystemRoot', 'TEMP', 'TMP', 'LANG']) if (process.env[name]) env[name] = process.env[name];
  return env;
}

/* Ruta absoluta del intérprete: se resuelve una vez y después nunca se busca en PATH. */
export function findPython(candidates = ['python', 'python3']) {
  for (const command of candidates.filter(Boolean)) {
    const probe = spawnSync(command, ['-I', '-c', 'import sys; print(sys.executable); print(sys.version_info >= (3, 9))'], {encoding: 'utf8', timeout: 5000, windowsHide: true});
    const [executable, recent] = String(probe.stdout || '').trim().split(/\r?\n/);
    if (probe.status === 0 && recent === 'True' && executable && existsSync(executable)) return executable;
  }
  return null;
}

function run(command, args, input, timeoutMs) {
  return new Promise(resolve => {
    let child;
    try {
      child = spawn(command, args, {cwd: os.tmpdir(), env: minimalEnv(), windowsHide: true, stdio: ['pipe', 'pipe', 'ignore']});
    } catch {
      return resolve({ok: false, stdout: ''});
    }
    let stdout = '';
    let done = false;
    const finish = result => { if (!done) { done = true; clearTimeout(timer); resolve(result); } };
    const timer = setTimeout(() => { child.kill(); finish({ok: false, timedOut: true, stdout: ''}); }, timeoutMs);
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => {
      stdout += chunk;
      if (stdout.length > MAX_OUTPUT) { child.kill(); finish({ok: false, stdout: ''}); }
    });
    child.on('error', () => finish({ok: false, stdout: ''}));
    child.on('close', status => finish({ok: status === 0 || status === 1, stdout}));
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}

const RUFF_RULES = 'E,W,F,N,B,C90';
/* Reglas de Ruff que ya cubre el análisis con ast: no se repiten en la misma línea. */
const RUFF_DUPLICATES = Object.freeze({
  F401: 'importacion-sin-uso', F841: 'variable-sin-uso', F821: 'nombre-no-definido', E701: 'varias-sentencias', E702: 'varias-sentencias',
  E703: 'varias-sentencias', E711: 'comparacion-none', E722: 'except-generico', E741: 'nombre-ambiguo', N802: 'nombre-funcion',
  N806: 'nombre-variable', N816: 'nombre-variable', N801: 'nombre-clase', C901: 'complejidad-alta', E501: 'linea-larga',
  B006: 'argumento-mutable', F541: 'fstring-vacia', E999: 'sintaxis', W191: 'sangria-tabulador', E111: 'sangria-irregular'
});
function ruffCategory(code) {
  if (/^(E9|F8[0-9]{2}|F6|F7|B)/.test(code)) return ['error_posible', 'aviso'];
  if (/^(N|E1|E2|E3|E5|W)/.test(code)) return ['legibilidad', 'estilo'];
  if (code.startsWith('C9')) return ['complejidad', 'aviso'];
  return ['buenas_practicas', 'estilo'];
}
/* Convierte la salida JSON de `ruff check --output-format json` en hallazgos con el formato común. */
export function fromRuff(items, code, existing = []) {
  if (!Array.isArray(items)) return [];
  const lines = String(code).split('\n');
  const taken = new Set(existing.map(item => item.regla + ':' + item.linea));
  const out = [];
  for (const item of items.slice(0, 40)) {
    const rule = typeof item?.code === 'string' ? item.code : '';
    const linea = Number.isInteger(item?.location?.row) ? item.location.row : null;
    if (!/^[A-Z]+[0-9]+$/.test(rule) || (RUFF_DUPLICATES[rule] && taken.has(RUFF_DUPLICATES[rule] + ':' + linea))) continue;
    const [categoria, severidad] = ruffCategory(rule);
    out.push({regla: rule, categoria, severidad, linea, fragmento: linea ? String(lines[linea - 1] ?? '').trim().slice(0, 120) : '',
      mensaje: rule + ' · ' + String(item.message || '').slice(0, 200), herramienta: 'ruff'});
  }
  return out;
}

/* Valida la respuesta del analizador: es un proceso propio, pero su salida se trata como datos. */
function clean(raw, code) {
  let data;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!data || typeof data !== 'object' || data.error || !data.hechos || !Array.isArray(data.hallazgos)) return null;
  const lines = String(code).split('\n');
  const hallazgos = data.hallazgos.filter(item => item && typeof item.regla === 'string' && Object.hasOwn(SEVERITY, item.severidad)).map(item => {
    const linea = Number.isInteger(item.linea) && item.linea >= 1 && item.linea <= lines.length ? item.linea : null;
    return {regla: item.regla.slice(0, 40), categoria: String(item.categoria).slice(0, 30), severidad: item.severidad, linea,
      fragmento: linea ? lines[linea - 1].trim().slice(0, 120) : '', mensaje: String(item.mensaje).slice(0, 300), herramienta: 'ast'};
  });
  return {version: String(data.version || ''), python: String(data.python || ''), hechos: data.hechos, hallazgos};
}

export function createStaticAnalyzer({python = null, ruff = null, timeoutMs = 4000, enabled = true} = {}) {
  let interpreter;
  const resolve = () => {
    if (interpreter === undefined) interpreter = enabled ? findPython(python ? [python] : undefined) : null;
    return interpreter;
  };
  const ruffPath = ruff && existsSync(ruff) ? ruff : null;

  async function analyze({language, code, checks} = {}) {
    if (String(language).toLowerCase() !== 'python') return null;
    const executable = resolve();
    if (!executable) return null;
    const source = String(code ?? '').slice(0, MAX_CODE);
    const result = await run(executable, ['-I', '-X', 'utf8', '-B', SCRIPT], JSON.stringify({code: source, requisitos: checks || {}}), timeoutMs);
    const analysis = result.ok ? clean(result.stdout, source) : null;
    if (!analysis) return null;
    const herramientas = [{id: 'ast', nombre: 'Python ast', version: 'Python ' + analysis.python}];
    if (ruffPath) {
      const linted = await run(ruffPath, ['check', '--isolated', '--no-cache', '--quiet', '--output-format', 'json', '--select', RUFF_RULES, '--stdin-filename', 'estudiante.py', '-'], source, timeoutMs);
      let items = null;
      try { items = linted.ok ? JSON.parse(linted.stdout || '[]') : null; } catch { items = null; }
      if (items) {
        analysis.hallazgos.push(...fromRuff(items, source, analysis.hallazgos));
        herramientas.push({id: 'ruff', nombre: 'Ruff', version: ''});
      }
    }
    analysis.hallazgos.sort((a, b) => SEVERITY[a.severidad] - SEVERITY[b.severidad] || (a.linea ?? 1e9) - (b.linea ?? 1e9));
    return {...analysis, herramientas};
  }

  return {analyze, available: () => Boolean(resolve()), ruff: Boolean(ruffPath)};
}
