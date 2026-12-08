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
