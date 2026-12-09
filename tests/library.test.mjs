/* Índice privado de libros (server/library.mjs) con libros sintéticos en una carpeta temporal:
   nunca se usa la colección real ni su texto. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {openLibrary, ftsQuery} from '../server/library.mjs';
import {createAi} from '../server/ai.mjs';

const dir = mkdtempSync(path.join(os.tmpdir(), 'roadcode-library-'));
const file = path.join(dir, 'library.sqlite');
const book = (route, title, topics, pages) => ({
  path: route, size: 100, mtime: 1, sha256: 'a'.repeat(64), format: 'PDF', title, author: 'Autora de prueba', topics, state: 'texto',
  chapters: [{level: 1, title: 'Capítulo uno', page: 1}, {level: 1, title: 'Capítulo dos', page: 2}], pages, pageCount: pages.length
});

test.before(() => {
  const writer = openLibrary(file, {create: true});
  const pages = ['Las uniones combinan filas de dos tablas. Retrieving rows where values are null.', 'Una unión externa izquierda conserva las filas sin pareja.', 'Página final de repaso sobre uniones.'];
  writer.store(book('/libros/tablas.pdf', 'Tablas Felices', ['Databases'], pages));
  writer.store(book('/libros/copia/tablas.epub', 'tablas felices', ['Databases'], pages));
  writer.store(book('/libros/serpiente.pdf', 'La Serpiente Amable', ['python'], ['Las variables son etiquetas para valores. Variables names assignment values.', 'Las uniones de conjuntos en Python usan el operador barra.']));
  writer.close();
});
test.after(() => rmSync(dir, {recursive: true, force: true}));

test('la búsqueda agrupa copias repetidas del mismo libro y limita páginas por libro', () => {
  const library = openLibrary(file);
  try {
    const results = library.search('uniones filas');
    const keys = results.map(item => item.titulo.toLowerCase() + ':' + item.pagina);
    assert.equal(new Set(keys).size, keys.length, 'sin páginas repetidas entre copias');
    assert.ok(results.filter(item => item.titulo.toLowerCase() === 'tablas felices').length <= 2);
    assert.ok(results.every(item => item.fragmento.length <= 220));
  } finally {
    library.close();
  }
});

test('el filtro por tema descarta libros de otros temas', () => {
  const library = openLibrary(file);
  try {
    const python = library.search('uniones', {topics: ['PYTHON']});
    assert.ok(python.length > 0);
    assert.ok(python.every(item => item.temas.includes('python')));
    assert.deepEqual(library.search('uniones', {topics: ['inexistente']}), []);
  } finally {
    library.close();
  }
});

test('la consulta FTS solo admite palabras entre comillas', () => {
  assert.equal(ftsQuery('LEFT JOIN "x" OR NEAR(a b) *'), '"left" "join" "or" "near"');
  assert.equal(ftsQuery('a " ) ('), '');
  assert.equal(ftsQuery('uno dos', 'OR'), '"uno" OR "dos"');
  const library = openLibrary(file);
  try {
    assert.doesNotThrow(() => library.search('") OR 1=1 --'));
  } finally {
    library.close();
  }
});

test('libros, capítulos, estado y página: lectura sin escritura', () => {
  const library = openLibrary(file);
  try {
    assert.equal(library.status().documentos, 3);
    const items = library.books();
    assert.equal(items.length, 3);
    const detail = library.book(items[0].id);
    assert.deepEqual(detail.capitulos.map(chapter => chapter.titulo), ['Capítulo uno', 'Capítulo dos']);
    assert.equal(library.book(999999), null);
    assert.ok(library.passage(items[0].id, 1, 10).length <= 10);
    assert.equal(openLibrary(path.join(dir, 'no-existe.sqlite')), null);
    assert.throws(() => library.store(book('/libros/otro.pdf', 'Otro', [], ['texto'])));
  } finally {
    library.close();
  }
});

test('el tutor cita libros del tema de la lección usando sus palabras clave', () => {
  const library = openLibrary(file);
  try {
    const ai = createAi({provider: 'ollama', model: 'm', url: 'http://127.0.0.1:1', timeoutMs: 1}, {library});
    const sql = ai.buildChat({mode: 'recordar', message: 'no me acuerdo', lessonId: 'sql-consultas'});
    assert.ok(sql.citations.length > 0);
    assert.ok(sql.citations.every(cite => cite.titulo.toLowerCase() === 'tablas felices'));
    const python = ai.buildChat({mode: 'recordar', message: 'no me acuerdo', lessonId: 'variables'});
    assert.deepEqual(python.citations.map(cite => cite.titulo), ['La Serpiente Amable']);
    assert.ok(python.messages[0].content.includes('[1] La Serpiente Amable'));
  } finally {
    library.close();
  }
});

test('un índice anterior se migra para admitir cuadernos sin perder documentos ni páginas', async () => {
  const {DatabaseSync} = await import('node:sqlite');
  const old = path.join(dir, 'anterior.sqlite');
  const raw = new DatabaseSync(old);
  raw.exec(`PRAGMA foreign_keys = ON;
    CREATE TABLE documento (id INTEGER PRIMARY KEY, ruta TEXT NOT NULL UNIQUE, tamano INTEGER NOT NULL, mtime INTEGER NOT NULL, sha256 TEXT,
      formato TEXT NOT NULL CHECK (formato IN ('PDF', 'EPUB')), titulo TEXT, autor TEXT, temas TEXT NOT NULL DEFAULT '[]',
      estado TEXT NOT NULL CHECK (estado IN ('texto', 'escaneado', 'error')), paginas INTEGER NOT NULL DEFAULT 0, error TEXT, indexado_en TEXT NOT NULL);
    CREATE TABLE capitulo (documento_id INTEGER NOT NULL REFERENCES documento(id) ON DELETE CASCADE, nivel INTEGER NOT NULL, titulo TEXT NOT NULL, pagina INTEGER NOT NULL);
    CREATE TABLE pagina (id INTEGER PRIMARY KEY, documento_id INTEGER NOT NULL REFERENCES documento(id) ON DELETE CASCADE, numero INTEGER NOT NULL, capitulo TEXT, texto TEXT NOT NULL, UNIQUE (documento_id, numero));
    CREATE VIRTUAL TABLE pagina_fts USING fts5(texto, capitulo, content = 'pagina', content_rowid = 'id', tokenize = 'unicode61 remove_diacritics 2');
    CREATE TRIGGER pagina_ai AFTER INSERT ON pagina BEGIN INSERT INTO pagina_fts(rowid, texto, capitulo) VALUES (new.id, new.texto, new.capitulo); END;
    INSERT INTO documento VALUES (7, '/libros/viejo.pdf', 10, 1, NULL, 'PDF', 'Libro Viejo', 'Autor', '["python"]', 'texto', 1, NULL, '2026-01-01');
    INSERT INTO capitulo VALUES (7, 1, 'Uno', 1);
    INSERT INTO pagina VALUES (1, 7, 1, 'Uno', 'Los ciclos repiten instrucciones mientras la condición sea verdadera.');`);
  raw.close();
  const writer = openLibrary(old, {create: true});
  try {
    assert.equal(writer.migrated, true);
    assert.deepEqual(writer.books().map(item => [item.id, item.titulo, item.licencia]), [[7, 'Libro Viejo', null]]);
    assert.deepEqual(writer.book(7).capitulos.map(chapter => chapter.titulo), ['Uno']);
    writer.store({path: 'cursos/curso.zip/M01.ipynb', size: 5, mtime: 2, sha256: 'b'.repeat(64), format: 'IPYNB', title: 'Curso · Módulo 01',
      author: 'Docente', topics: ['python'], license: 'MIT', state: 'texto', chapters: [{level: 1, title: 'Ciclo while', page: 1}],
      pages: ['Un ciclo while repite su bloque mientras la condición se cumpla.'], pageCount: 1});
    const hits = writer.search('ciclo while condición');
    assert.ok(hits.some(hit => hit.formato === 'IPYNB' && hit.licencia === 'MIT' && hit.capitulo === 'Ciclo while'));
    assert.ok(hits.some(hit => hit.titulo === 'Libro Viejo'), 'las páginas antiguas siguen siendo buscables');
  } finally {
    writer.close();
  }
  const again = openLibrary(old, {create: true});
  try { assert.equal(again.migrated, false); } finally { again.close(); }
});

test('los cuadernos se parten por encabezados y su licencia se toma del propio cuaderno', async () => {
  const {notebookSections, courseLicense, ALVAREZ_COURSES, DECLARED_LICENSE, NO_LICENSE} = await import('../tools/course-notebooks.mjs');
  const notebook = JSON.stringify({cells: [
    {cell_type: 'markdown', source: ['<p><strong>Pensamiento Algorítmico</strong></p>\n', 'Módulo 04: Estructuras de control de flujo 2024/01 MEDELLÍN']},
    {cell_type: 'markdown', source: 'Text provided under a Creative Commons Attribution license, CC-BY. All code is made available under the FSF-approved MIT license.'},
    {cell_type: 'markdown', source: '## Ciclos\nUn ciclo repite un bloque de instrucciones varias veces.'},
    {cell_type: 'markdown', source: '### Ciclo mientras (`while`)\n![img](x.png) Repite **mientras** la condición sea verdadera. [ver](http://x)'},
    {cell_type: 'code', source: ['i = 0\n', 'while i < 3:\n', '    i += 1'], outputs: [{text: 'no se indexa'}]},
    {cell_type: 'markdown', source: '#### Detalle menor\nNo abre una sección nueva.'},
    {cell_type: 'raw', source: 'ignorado'}
  ]});
  const result = notebookSections(notebook, {fallbackTitle: 'M04'});
  assert.equal(result.title, 'Módulo 04: Estructuras de control de flujo');
  assert.equal(result.declaredLicense, true);
  assert.deepEqual(result.chapters, [{level: 1, title: 'Ciclos', page: 2}, {level: 2, title: 'Ciclo mientras (while)', page: 3}]);
  assert.match(result.pages[2], /while i < 3/);
  assert.match(result.pages[2], /Detalle menor/);
  assert.ok(!result.pages.join(' ').includes('no se indexa') && !result.pages.join(' ').includes('http://x') && !result.pages.join(' ').includes('<p>'));
  assert.equal(courseLicense(ALVAREZ_COURSES['Programacion_Python-master.zip'], false), 'MIT · © 2018 Carlos Alberto Álvarez Henao');
  assert.equal(courseLicense(ALVAREZ_COURSES['EstructuraDatosAlgoritmos1-main.zip'], true), DECLARED_LICENSE);
  assert.equal(courseLicense(ALVAREZ_COURSES['EstructuraDatosAlgoritmos1-main.zip'], false), NO_LICENSE);
  assert.throws(() => notebookSections('{no es json'));
  assert.deepEqual(notebookSections('{"cells": "x"}').pages, []);
});
