/*
 * Lectura en memoria de ZIP (EPUB y cursos) y de cuadernos Jupyter para el índice privado.
 *
 * Los cursos de Carlos Alberto Álvarez Henao (Universidad EAFIT) llegan como ZIP de sus repositorios.
 * Nunca se extraen ni se modifican: cada cuaderno se lee en memoria y se parte en secciones que
 * empiezan en un encabezado, para citar «curso · cuaderno · sección». Su contenido se trata como no
 * confiable: solo se usan las celdas de texto y de código como texto plano; nunca se ejecuta nada.
 */
import {inflateRawSync} from 'node:zlib';

/* Cursos admitidos y su atribución, tomada de los propios archivos (LICENSE y cabecera de los cuadernos). */
export const ALVAREZ_COURSES = Object.freeze({
  'Programacion_Python-master.zip': {course: 'Programación de Computadores (EAFIT)', topics: ['python', 'cursos-alvarez'],
    license: 'MIT · © 2018 Carlos Alberto Álvarez Henao', repo: 'https://github.com/carlosalvarezh/Programacion_Python'},
  'Pensamiento_Algoritmico-main.zip': {course: 'Pensamiento Algorítmico (EAFIT)', topics: ['python', 'cursos-alvarez'],
    license: 'MIT · © 2021 Carlos Alberto Álvarez Henao', repo: 'https://github.com/carlosalvarezh/Pensamiento_Algoritmico'},
  'EstructuraDatosAlgoritmos1-main.zip': {course: 'Estructura de Datos y Algoritmos I (EAFIT)', topics: ['python', 'cursos-alvarez', 'algoritmos'],
    license: null, repo: 'https://github.com/carlosalvarezh/EstructuraDatosAlgoritmos1'},
  'EstructuraDatosAlgoritmos2-main.zip': {course: 'Estructura de Datos y Algoritmos II (EAFIT)', topics: ['python', 'cursos-alvarez', 'algoritmos'],
    license: null, repo: 'https://github.com/carlosalvarezh/EstructuraDatosAlgoritmos2'}
});
export const ALVAREZ_AUTHOR = 'Carlos Alberto Álvarez Henao';
const DECLARED = /Creative Commons Attribution license,?\s*CC-BY[\s\S]{0,80}MIT license/i;
export const DECLARED_LICENSE = 'Texto CC BY · código MIT · © Carlos Alberto Álvarez Henao';
export const NO_LICENSE = 'Sin licencia declarada: solo como referencia';

/* ZIP leído en memoria (sin ZIP64): nombres de las entradas y lector de cada una. */
export function readZip(buffer) {
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw Error('ZIP sin directorio central');
  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  const entries = new Map();
  for (let i = 0; i < count; i++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw Error('Entrada ZIP no válida');
    const method = buffer.readUInt16LE(offset + 10);
    const compressed = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const local = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength);
    entries.set(name, {method, compressed, local});
    offset += 46 + nameLength + extraLength + commentLength;
  }
  function read(name) {
    const entry = entries.get(name);
    if (!entry) return null;
    const start = entry.local + 30 + buffer.readUInt16LE(entry.local + 26) + buffer.readUInt16LE(entry.local + 28);
    const raw = buffer.subarray(start, start + entry.compressed);
    if (entry.method === 0) return Buffer.from(raw);
    if (entry.method === 8) return inflateRawSync(raw, {maxOutputLength: 64 * 1024 * 1024});
    throw Error('Compresión ZIP no admitida');
  }
  return {names: [...entries.keys()], read};
}

const tidy = text => text.replace(/­/g, '').replace(/[ \t\f\v ]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const source = cell => (Array.isArray(cell?.source) ? cell.source.filter(line => typeof line === 'string').join('') : typeof cell?.source === 'string' ? cell.source : '');
/* Markdown y HTML a texto: sin etiquetas, imágenes ni direcciones de enlaces. */
const plain = text => text
  .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<br\s*\/?>|<\/(p|div|tr|li|h[1-6])>/gi, '\n')
  .replace(/<[^>]+>/g, ' ')
  .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/[*_]{1,3}([^*_\n]+)[*_]{1,3}/g, '$1')
  .replace(/`+/g, '');
const HEADING = /^(#{1,4})\s+(.+?)\s*#*\s*$/;

/* Encabezado de un cuaderno de Álvarez: «Módulo 04: …» o «Sesión 03 - …» en sus primeras celdas.
   Si repite el nombre del curso al principio («Estructura de Datos y Algoritmos I …»), se quita. */
function notebookTitle(cells, fallback, courseName = '') {
  const prefix = courseName.replace(/\s*\(.*\)\s*$/, '').trim().toLowerCase();
  for (const cell of cells.slice(0, 4)) {
    if (cell?.cell_type !== 'markdown') continue;
    const text = tidy(plain(source(cell))).replace(/\s+/g, ' ');
    const match = /((?:M[oó]dulo|Sesi[oó]n|Semana)\s*\d+[^|]*?)(?=\s+(?:19|20)\d{2}\b|\s+MEDELL|$)/i.exec(text);
    if (match) return match[1].trim().slice(0, 140);
    const course = /^(.{4,120}?)\s+(?:19|20)\d{2}\b/.exec(text);
    if (course && !/EAFIT/i.test(course[1])) {
      const title = course[1].trim();
      const rest = prefix && title.toLowerCase().startsWith(prefix + ' ') ? title.slice(prefix.length).trim() : title;
      return rest.charAt(0).toUpperCase() + rest.slice(1);
    }
  }
  return fallback;
}

/* Cuaderno → secciones (una por encabezado de los dos niveles superiores) y capítulos para citar. */
export function notebookSections(json, {fallbackTitle = 'Cuaderno', maxSection = 12000, courseName = ''} = {}) {
  const notebook = JSON.parse(json);
  const cells = Array.isArray(notebook?.cells) ? notebook.cells.filter(cell => cell && typeof cell === 'object') : [];
  const levels = [];
  for (const cell of cells) {
    if (cell.cell_type !== 'markdown') continue;
    for (const line of source(cell).split('\n')) {
      const match = HEADING.exec(line.trim());
      if (match) levels.push(match[1].length);
    }
  }
  const top = levels.length ? Math.min(...levels) : 1;
  const pages = [];
  const chapters = [];
  let current = [];
  let pending = null;
  const flush = () => {
    const text = tidy(current.join('\n'));
    current = [];
    if (text.length < 40 && !pending) return;
    for (let start = 0; start < Math.max(text.length, 1); start += maxSection) {
      pages.push(text.slice(start, start + maxSection));
      if (start === 0 && pending) chapters.push({...pending, page: pages.length});
    }
    pending = null;
  };
  for (const cell of cells) {
    const text = source(cell);
    if (cell.cell_type === 'code') { if (text.trim()) current.push(text); continue; }
    if (cell.cell_type !== 'markdown') continue;
    for (const line of text.split('\n')) {
      const match = HEADING.exec(line.trim());
      const title = match ? tidy(plain(match[2])).replace(/\s+/g, ' ').slice(0, 200) : '';
      if (match && title && match[1].length <= top + 1) {
        flush();
        pending = {level: match[1].length - top + 1, title};
      }
      current.push(match ? title : plain(line));
    }
  }
  flush();
  return {
    title: notebookTitle(cells, fallbackTitle, courseName), pages, chapters,
    declaredLicense: cells.slice(0, 4).some(cell => DECLARED.test(source(cell)))
  };
}

/* Licencia de un cuaderno: la que declara él mismo o, si no, la del repositorio del curso. */
export function courseLicense(course, declared) {
  if (declared) return DECLARED_LICENSE;
  return course.license || NO_LICENSE;
}
