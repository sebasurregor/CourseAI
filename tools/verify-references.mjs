#!/usr/bin/env node
/*
 * Comprueba las citas de assets/js/lesson-depth.js contra el índice privado de este equipo.
 *
 * Para cada cita con `id` (inicio del SHA-256 del archivo): el documento existe, la página o sección
 * citada contiene al menos uno de los títulos entre «…» de `where` y, si se indica la página impresa,
 * ese número aparece en la página. Solo lee el índice (modo de solo lectura) y no muestra texto de
 * los libros: imprime una línea por cita con OK o el motivo del fallo.
 *
 * Uso: node tools/verify-references.mjs [--db <archivo>]
 */
import {createRequire} from 'node:module';
import {openLibrary} from '../server/library.mjs';
import {loadConfig, loadEnvFile} from '../server/config.mjs';

const require = createRequire(import.meta.url);
const lessonDepth = require('../assets/js/lesson-depth.js');
const args = process.argv.slice(2);
loadEnvFile();
const dbPath = args.includes('--db') ? args[args.indexOf('--db') + 1] : loadConfig().library.file;
const normalize = text => String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').toLowerCase();

const library = openLibrary(dbPath);
if (!library) {
  console.error('No hay índice privado en ' + dbPath + '. Ejecuta npm run library:index.');
  process.exit(1);
}
let failures = 0;
let unverified = 0;
let verified = 0;
let official = 0;
try {
  const documents = library.documentsBySha();
  for (const [lesson, depth] of Object.entries(lessonDepth)) {
    for (const source of depth.sources) {
      const label = lesson + ' · ' + source.title + ' · ' + source.where + ' · ' + source.unit + ' ' + source.page;
      if (source.url) { official++; continue; }
      if (!source.id) { unverified++; continue; }
      const prefix = source.id.replace(/^sha256:/, '');
      const document = documents.find(item => item.sha256?.startsWith(prefix));
      const problem = !document ? 'el documento no está en el índice'
        : (() => {
          const text = normalize(library.passage(document.id, source.page, 20000));
          if (!text) return 'la página o sección no tiene texto';
          const titles = [...source.where.matchAll(/«([^»]+)»/g)].map(match => normalize(match[1]));
          if (!titles.some(title => text.includes(title))) return 'no aparece ningún título citado';
          if (source.printed && !new RegExp('(^|\\D)' + source.printed + '(\\D|$)').test(text)) return 'no aparece la página impresa ' + source.printed;
          return '';
        })();
      if (problem) { failures++; console.log('FALLA  ' + label + ' → ' + problem); }
      else { verified++; console.log('OK     ' + label); }
    }
  }
} finally {
  library.close();
}
console.log('Resumen: ' + verified + ' citas comprobadas, ' + failures + ' con fallos, ' + unverified + ' sin identificador de fuente (pendientes).');
if (official) console.log('Referencias web oficiales (comprobación separada): ' + official);
process.exit(failures ? 1 : 0);
