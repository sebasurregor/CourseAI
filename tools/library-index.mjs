#!/usr/bin/env node
/*
 * Índice privado de la biblioteca personal.
 *
 * Lee los PDF y EPUB de la colección en modo de solo lectura y guarda el texto por página
 * (PDF) o por sección (EPUB) en una base SQLite con FTS5 situada FUERA del repositorio y de
 * la carpeta servida. Nunca copia ni modifica los libros. Solo se reindexan los archivos que
 * cambiaron (tamaño o fecha). Los documentos sin texto extraíble quedan como «escaneado» y
 * solo conservan su ficha bibliográfica.
 *
 * También indexa los cuadernos de los cursos abiertos de Carlos Alberto Álvarez Henao (ZIP de sus
 * repositorios, sin extraerlos) con su licencia y atribución: ver tools/course-notebooks.mjs.
 *
 * Uso: node tools/library-index.mjs [--source <carpeta>] [--courses <carpeta>] [--db <archivo>] [--only <texto>] [--limit N] [--force]
 */
import {createHash} from 'node:crypto';
import {createReadStream, readFileSync, readdirSync, statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openLibrary, defaultLibraryPath} from '../server/library.mjs';
import {loadEnvFile} from '../server/config.mjs';
import {ALVAREZ_AUTHOR, ALVAREZ_COURSES, courseLicense, notebookSections, readZip} from './course-notebooks.mjs';

loadEnvFile();
const repoRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const option = name => {
  const index = args.indexOf('--' + name);
  return index >= 0 ? args[index + 1] : undefined;
};
const sourceFolder = option('source') || process.env.LIBRARY_SOURCE;
if (!sourceFolder) fail('Indica la carpeta de libros con --source o LIBRARY_SOURCE.');
const source = path.resolve(sourceFolder);
const dbPath = path.resolve(option('db') || process.env.LIBRARY_DB || defaultLibraryPath());
const courses = path.resolve(option('courses') || process.env.LIBRARY_COURSES || path.join(repoRoot, '..', 'Clases_Ejemplos', 'Cursos gratis EAFIT'));
const only = (option('only') || '').toLowerCase();
// --force vuelve a leer los cuadernos aunque su ZIP no haya cambiado (p. ej. tras mejorar el lector).
const force = args.includes('--force');
const limit = Number(option('limit') || Infinity);
const inside = (child, parent) => {
  const relative = path.relative(parent, child);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
};

function fail(message) {
  console.error(message);
  process.exit(1);
}
if (inside(dbPath, repoRoot)) fail('El índice no puede guardarse dentro del repositorio ni de la carpeta servida: ' + dbPath);
if (inside(dbPath, source)) fail('El índice no puede guardarse dentro de la carpeta de libros, que es de solo lectura.');
if (inside(dbPath, courses)) fail('El índice no puede guardarse dentro de la carpeta de cursos, que es de solo lectura.');
try { if (!statSync(source).isDirectory()) throw Error(); } catch { fail('No existe la carpeta de libros: ' + source); }

const inventoryFile = path.resolve(option('inventory') || process.env.LIBRARY_INVENTORY || path.join(path.dirname(dbPath), 'knowledge_inventory.json'));
if (inside(inventoryFile, repoRoot)) fail('El inventario debe estar fuera del repositorio.');
const inventory = new Map();
try {
  const data = JSON.parse(readFileSync(inventoryFile, 'utf8'));
  for (const record of data.registros) inventory.set(record.sha256, record);
} catch (error) {
  if (error.code !== 'ENOENT' || option('inventory') || process.env.LIBRARY_INVENTORY) {
    fail('No se pudo leer el inventario privado indicado. Comprueba su ruta y su formato JSON.');
  }
  // Sin inventario opcional, el indexador usa metadatos del archivo.
}

function walk(folder) {
  const found = [];
  for (const entry of readdirSync(folder, {withFileTypes: true})) {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) found.push(...walk(full));
    else if (/\.(pdf|epub)$/i.test(entry.name)) found.push(full);
  }
  return found;
}

function sha256(file) {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    createReadStream(file).on('data', chunk => hash.update(chunk)).on('end', () => resolve(hash.digest('hex'))).on('error', reject);
  });
}

const tidy = text => text.replace(/\u00ad/g, '').replace(/[ \t\f\v\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const MAX_PAGE = 12000;

/* ---------- PDF ---------- */
let pdfjs;
async function readPdf(file) {
  pdfjs ??= await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data = new Uint8Array(readFileSync(file));
  const task = pdfjs.getDocument({data, isEvalSupported: false, disableFontFace: true, useSystemFonts: false, verbosity: 0, stopAtErrors: false});
  const doc = await task.promise;
  try {
    const info = await doc.getMetadata().catch(() => ({}));
    const chapters = [];
    const outline = await doc.getOutline().catch(() => null);
    async function visit(items, level) {
      for (const item of items || []) {
        let page = null;
        try {
          const dest = typeof item.dest === 'string' ? await doc.getDestination(item.dest) : item.dest;
          if (Array.isArray(dest) && dest[0] !== undefined) page = (typeof dest[0] === 'object' ? await doc.getPageIndex(dest[0]) : dest[0]) + 1;
        } catch { /* destino roto */ }
        const title = tidy(String(item.title || '')).slice(0, 200);
        if (title && Number.isInteger(page)) chapters.push({level, title, page});
        if (item.items?.length && level < 2) await visit(item.items, level + 1);
      }
    }
    await visit(outline, 1);
    chapters.sort((a, b) => a.page - b.page || a.level - b.level);
    const pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
      try {
        const page = await doc.getPage(n);
        const content = await page.getTextContent();
        let text = '';
        for (const item of content.items) {
          if (typeof item.str !== 'string') continue;
          text += item.str + (item.hasEOL ? '\n' : ' ');
        }
        pages.push(tidy(text).slice(0, MAX_PAGE));
        page.cleanup();
      } catch {
        pages.push('');
      }
    }
    return {
      kind: 'PDF', pages, chapters,
      title: info?.info?.Title ? String(info.info.Title).trim() : null,
      author: info?.info?.Author ? String(info.info.Author).trim() : null
    };
  } finally {
    await task.destroy();
  }
}

/* ---------- EPUB (ZIP leído en memoria, sin escribir nada) ---------- */

const entities = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”'};
function decode(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
      const value = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(value) && value > 0 && value < 0x110000 ? String.fromCodePoint(value) : ' ';
    }
    return entities[code.toLowerCase()] ?? match;
  });
}
const htmlText = html => tidy(decode(html
  .replace(/<(script|style|head)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<\/(p|div|h[1-6]|li|tr|pre|blockquote|section)>|<br\s*\/?>/gi, '\n')
  .replace(/<[^>]+>/g, ' ')));
const attr = (tag, name) => new RegExp('\\b' + name + '\\s*=\\s*"([^"]*)"', 'i').exec(tag)?.[1] ?? new RegExp('\\b' + name + "\\s*=\\s*'([^']*)'", 'i').exec(tag)?.[1];

function readEpub(file) {
  const {read} = readZip(readFileSync(file));
  const container = read('META-INF/container.xml')?.toString('utf8');
  const opfPath = container && attr(/<rootfile\b[^>]*>/i.exec(container)?.[0] || '', 'full-path');
  if (!opfPath) throw Error('EPUB sin OPF');
  const opf = read(opfPath).toString('utf8');
  const baseDir = path.posix.dirname(opfPath);
  const manifest = new Map();
  for (const tag of opf.match(/<item\b[^>]*>/gi) || []) manifest.set(attr(tag, 'id'), attr(tag, 'href'));
  const spine = (opf.match(/<itemref\b[^>]*>/gi) || []).map(tag => manifest.get(attr(tag, 'idref'))).filter(Boolean);
  const meta = tag => {
    const match = new RegExp('<dc:' + tag + '\\b[^>]*>([\\s\\S]*?)</dc:' + tag + '>', 'i').exec(opf);
    return match ? tidy(decode(match[1].replace(/<[^>]+>/g, ''))) : null;
  };
  const pages = [];
  const chapters = [];
  for (const href of spine) {
    const name = path.posix.normalize(path.posix.join(baseDir === '.' ? '' : baseDir, decodeURIComponent(href.split('#')[0])));
    const html = read(name)?.toString('utf8');
    if (!html) continue;
    const text = htmlText(html);
    if (text.length < 40) continue;
    const heading = /<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/i.exec(html) || /<title>([\s\S]*?)<\/title>/i.exec(html);
    const title = heading ? tidy(decode(heading[1].replace(/<[^>]+>/g, ' '))).slice(0, 200) : '';
    // Las secciones largas se parten en bloques para que las citas sean precisas.
    for (let start = 0; start < text.length; start += MAX_PAGE) {
      pages.push(text.slice(start, start + MAX_PAGE));
      if (start === 0 && title) chapters.push({level: 1, title, page: pages.length});
    }
  }
  return {kind: 'EPUB', pages, chapters, title: meta('title'), author: meta('creator')};
}

/* ---------- Indexación incremental ---------- */
const library = openLibrary(dbPath, {create: true});
if (library.migrated) console.log('Índice actualizado para admitir cuadernos (IPYNB) y licencias; se conservaron todos los documentos.');
const files = walk(source).filter(file => !only || file.toLowerCase().includes(only)).sort();
const summary = {texto: 0, escaneado: 0, error: 0, sinCambios: 0};
let processed = 0;
console.log('Índice privado: ' + dbPath);
console.log('Fuente (solo lectura): ' + source + ' · ' + files.length + ' archivos');
for (const [index, file] of files.entries()) {
  if (processed >= limit) break;
  const relative = path.relative(source, file).split(path.sep).join('/');
  const stat = statSync(file);
  if (library.unchanged(relative, stat.size, Math.round(stat.mtimeMs))) { summary.sinCambios++; continue; }
  processed++;
  const label = '[' + (index + 1) + '/' + files.length + '] ' + relative;
  const started = Date.now();
  const format = /\.epub$/i.test(file) ? 'EPUB' : 'PDF';
  try {
    const hash = await sha256(file);
    const known = inventory.get(hash);
    const book = format === 'EPUB' ? readEpub(file) : await readPdf(file);
    const characters = book.pages.reduce((sum, page) => sum + page.length, 0);
    const state = book.pages.length && characters / book.pages.length >= 120 ? 'texto' : 'escaneado';
    library.store({
      path: relative, size: stat.size, mtime: Math.round(stat.mtimeMs), sha256: hash, format,
      title: known?.titulo || book.title || path.basename(file).replace(/\.[^.]+$/, ''),
      author: known?.autor || book.author || null,
      topics: known?.temas || relative.split('/').slice(0, -1),
      state, pages: state === 'texto' ? book.pages : [], chapters: book.chapters, pageCount: book.pages.length
    });
    summary[state]++;
    console.log(label + ' · ' + book.pages.length + (format === 'PDF' ? ' páginas' : ' secciones') + ' · ' + state + ' · ' + ((Date.now() - started) / 1000).toFixed(1) + ' s');
  } catch (error) {
    library.storeError({path: relative, size: stat.size, mtime: Math.round(stat.mtimeMs), format, message: String(error.message || error).slice(0, 200)});
    summary.error++;
    console.log(label + ' · error: ' + String(error.message || error).slice(0, 160));
  }
}
/* ---------- Cursos de Álvarez: un documento por cuaderno, una «página» por sección ---------- */
const present = new Set(files.map(file => path.relative(source, file).split(path.sep).join('/')));
let coursesRead = false;
try {
  const zips = readdirSync(courses).filter(name => Object.hasOwn(ALVAREZ_COURSES, name)).sort();
  coursesRead = true;
  console.log('Cursos (solo lectura): ' + courses + ' · ' + zips.length + ' ZIP de Álvarez');
  const seen = new Set();
  for (const zip of zips) {
    const course = ALVAREZ_COURSES[zip];
    const file = path.join(courses, zip);
    const stat = statSync(file);
    const mtime = Math.round(stat.mtimeMs);
    const archive = readZip(readFileSync(file));
    const notebooks = archive.names.filter(name => /\.ipynb$/i.test(name) && !/(^|\/)(images|\.ipynb_checkpoints)\//i.test(name)).sort();
    for (const name of notebooks) {
      const ruta = 'cursos/' + zip + '/' + name;
      if (only && !ruta.toLowerCase().includes(only)) continue;
      const bytes = archive.read(name);
      const hash = createHash('sha256').update(bytes).digest('hex');
      // Los cursos de Estructuras de Datos repiten el mismo «Crash Course»: se indexa una sola copia.
      if (seen.has(hash)) continue;
      seen.add(hash);
      present.add(ruta);
      if (!force && library.unchanged(ruta, stat.size, mtime)) { summary.sinCambios++; continue; }
      if (processed >= limit) continue;
      processed++;
      const record = {path: ruta, size: stat.size, mtime, format: 'IPYNB'};
      try {
        const fallbackTitle = path.posix.basename(name, '.ipynb').replace(/_/g, ' ');
        const notebook = notebookSections(bytes.toString('utf8'), {fallbackTitle, maxSection: MAX_PAGE, courseName: course.course});
        const state = notebook.pages.length ? 'texto' : 'escaneado';
        library.store({...record, sha256: hash, title: course.course + ' · ' + notebook.title, author: ALVAREZ_AUTHOR,
          topics: course.topics, license: courseLicense(course, notebook.declaredLicense),
          state, pages: notebook.pages, chapters: notebook.chapters, pageCount: notebook.pages.length});
        summary[state]++;
        console.log('[curso] ' + ruta + ' · ' + notebook.pages.length + ' secciones · ' + state);
      } catch (error) {
        library.storeError({...record, message: String(error.message || error).slice(0, 200)});
        summary.error++;
        console.log('[curso] ' + ruta + ' · error: ' + String(error.message || error).slice(0, 160));
      }
    }
  }
} catch (error) {
  if (coursesRead) throw error;
  console.log('Sin carpeta de cursos en ' + courses + ': se conservan los cuadernos ya indexados.');
}
// Con un filtro parcial no se borran los documentos que quedaron fuera de esta pasada.
if (!only && !Number.isFinite(limit)) library.removeMissing(present, coursesRead ? '' : 'cursos/');
library.close();
console.log('Resumen: ' + JSON.stringify(summary));
