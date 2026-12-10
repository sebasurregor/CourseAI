/* Proceso hijo de sql-runner.mjs: ejecuta una consulta en una base SQLite en memoria y responde JSON. */
import {DatabaseSync, constants} from 'node:sqlite';

const MAX_ROWS = 200;
const MAX_OUTPUT = 16384;
const DENIED = new Set([constants.SQLITE_ATTACH, constants.SQLITE_DETACH, constants.SQLITE_PRAGMA]);

const translations = [
  [/should this be a string literal/i, () => "Escribe los textos entre comillas simples, por ejemplo 'Ana'. Las comillas dobles se reservan para nombres de columnas."],
  [/^no such table: (.+)$/i, (_, name) => 'No existe la tabla «' + name + '». Revisa el nombre o los datos de prueba.'],
  [/^no such column: "?([^"\s]+)"?/i, (_, name) => 'No existe la columna «' + name + '». Revisa cómo se llama en la tabla.'],
  [/near "(.+?)": syntax error/i, (_, token) => 'Error de sintaxis cerca de «' + token + '». Revisa comas, comillas y el orden de las cláusulas.'],
  [/incomplete input/i, () => 'La sentencia está incompleta. ¿Falta cerrar un paréntesis o una comilla?'],
  [/not authorized/i, () => 'Esta operación no está permitida en el entorno de práctica (ATTACH y PRAGMA están desactivados).'],
  [/UNIQUE constraint failed: (.+)$/i, (_, column) => 'Ya existe una fila con ese valor en «' + column + '», que debe ser único.'],
  [/NOT NULL constraint failed: (.+)$/i, (_, column) => '«' + column + '» no puede quedar vacío (NULL).'],
  [/out of memory/i, () => 'La consulta necesita demasiada memoria para el entorno de práctica.']
];
function explain(error) {
  const message = String(error?.message || error).replace(/^Error: /, '');
  for (const [pattern, build] of translations) {
    const match = pattern.exec(message);
    if (match) return build(...match) + '\n(' + message + ')';
  }
  return message;
}
function cell(value) {
  if (value === null || value === undefined) return 'NULL';
  if (value instanceof Uint8Array) return '<blob de ' + value.length + ' bytes>';
  return String(value);
}

let input = '';
for await (const chunk of process.stdin) input += chunk;
const reply = result => process.stdout.write(JSON.stringify(result));
let request;
try {
  request = JSON.parse(input);
} catch {
  reply({phase: 'carga', error: 'Petición no válida.'});
  process.exit(0);
}

const db = new DatabaseSync(':memory:');
db.exec('PRAGMA hard_heap_limit = 33554432; PRAGMA foreign_keys = ON;');
// Tanto los datos iniciales editables como la consulta del taller pasan por la misma política.
db.setAuthorizer(action => (DENIED.has(action) ? constants.SQLITE_DENY : constants.SQLITE_OK));
try {
  db.exec(request.setup || '');
} catch (error) {
  reply({phase: 'carga', error: 'Los datos de prueba tienen un error: ' + explain(error)});
  process.exit(0);
}
const blocks = [];
const notes = [];
let size = 0;
try {
  if (!request.statements.length) throw Error('Escribe al menos una sentencia SQL.');
  if (request.statements.length > 20) throw Error('Ejecuta como máximo 20 sentencias a la vez.');
  for (const sql of request.statements) {
    const statement = db.prepare(sql);
    const columns = statement.columns().map(column => column.name);
    if (!columns.length) {
      const {changes} = statement.run();
      const verb = sql.trim().split(/\s+/)[0].toUpperCase();
      notes.push(verb + (['INSERT', 'UPDATE', 'DELETE'].includes(verb) ? ': ' + changes + (changes === 1 ? ' fila afectada.' : ' filas afectadas.') : ': ejecutada.'));
      continue;
    }
    statement.setReturnArrays(true);
    const lines = [columns.join(' | ')];
    let count = 0;
    for (const row of statement.iterate()) {
      if (++count > MAX_ROWS) {
        notes.push('Se muestran las primeras ' + MAX_ROWS + ' filas.');
        break;
      }
      const line = row.map(cell).join(' | ');
      size += line.length;
      if (size > MAX_OUTPUT) throw Error('La salida es demasiado grande. Usa WHERE o LIMIT para acotarla.');
      lines.push(line);
    }
    if (count === 0) notes.push('La consulta no devolvió filas.');
    blocks.push(lines.join('\n'));
  }
  reply({output: blocks.join('\n\n') + (blocks.length ? '\n' : ''), notes, stderr: ''});
} catch (error) {
  reply({output: blocks.join('\n\n'), notes, phase: 'ejecución', error: explain(error)});
}
db.close();
