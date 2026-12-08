/*
 * Ejecución de consultas SQL de las lecciones. Cada ejecución ocurre en un proceso hijo con una
 * base SQLite en memoria (node:sqlite, incluido en Node): sin archivos, sin red, sin ATTACH ni
 * PRAGMA para el estudiante, con límite de memoria de SQLite y un tiempo máximo tras el que el
 * proceso se termina. Así un bucle infinito o una consulta enorme no bloquean el servidor.
 */
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const child = fileURLToPath(new URL('./sql-child.mjs', import.meta.url));
export const SQL_LIMITS = Object.freeze({query: 8000, setup: 20000, timeoutMs: 3000, concurrent: 2});

/* Divide un guion en sentencias respetando comillas y comentarios. */
export function splitStatements(sql) {
  const statements = [];
  let start = 0;
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      i++;
      while (i < sql.length) {
        if (sql[i] === ch) {
          if (sql[i + 1] === ch) { i += 2; continue; }
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === '[') { const end = sql.indexOf(']', i); i = end < 0 ? sql.length : end + 1; continue; }
    if (ch === '-' && sql[i + 1] === '-') { const end = sql.indexOf('\n', i); i = end < 0 ? sql.length : end + 1; continue; }
    if (ch === '/' && sql[i + 1] === '*') { const end = sql.indexOf('*/', i + 2); i = end < 0 ? sql.length : end + 2; continue; }
    if (ch === ';') { statements.push(sql.slice(start, i)); start = i + 1; }
    i++;
  }
  statements.push(sql.slice(start));
  const blank = /^(?:\s|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)*$/;
  return statements.map(statement => statement.trim()).filter(statement => statement && !blank.test(statement));
}

let active = 0;
export function runSql({setup = '', query = ''}) {
  if (typeof setup !== 'string' || typeof query !== 'string') return Promise.resolve({phase: 'carga', error: 'Datos de ejecución no válidos.'});
  if (query.length > SQL_LIMITS.query) return Promise.resolve({phase: 'ejecución', error: 'La consulta supera los ' + SQL_LIMITS.query + ' caracteres.'});
  if (setup.length > SQL_LIMITS.setup) return Promise.resolve({phase: 'carga', error: 'Los datos de prueba son demasiado largos.'});
  if (active >= SQL_LIMITS.concurrent) return Promise.resolve({phase: 'carga', error: 'Hay otra consulta en curso. Espera un momento y vuelve a ejecutar.', busy: true});
  active++;
  return new Promise(resolve => {
    const proc = spawn(process.execPath, ['--max-old-space-size=64', '--disable-warning=ExperimentalWarning', child], {
      stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true, env: {}
    });
    let out = '';
    let done = false;
    const finish = result => {
      if (done) return;
      done = true;
      active--;
      clearTimeout(timer);
      resolve(result);
    };
    const timer = setTimeout(() => {
      proc.kill('SIGKILL');
      finish({phase: 'ejecución', error: 'Tiempo agotado (' + SQL_LIMITS.timeoutMs / 1000 + ' s). Revisa si tu consulta repite filas sin fin, por ejemplo en una CTE recursiva.'});
    }, SQL_LIMITS.timeoutMs);
    proc.stdout.on('data', chunk => {
      out += chunk;
      if (out.length > 64 * 1024) {
        proc.kill('SIGKILL');
        finish({phase: 'ejecución', error: 'La salida es demasiado grande.'});
      }
    });
    proc.on('error', () => finish({phase: 'carga', error: 'No se pudo iniciar el motor SQL.'}));
    proc.on('close', () => {
      try {
        finish(JSON.parse(out));
      } catch {
        finish({phase: 'ejecución', error: 'El motor SQL se detuvo sin respuesta (posible límite de memoria).'});
      }
    });
    proc.stdin.end(JSON.stringify({setup, statements: splitStatements(query)}));
  });
}
