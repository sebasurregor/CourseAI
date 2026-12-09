/*
 * Acceso al índice privado de libros (SQLite + FTS5) creado por tools/library-index.mjs.
 * El archivo vive fuera del repositorio. El servidor lo abre en solo lectura y únicamente
 * responde a peticiones del propio equipo: los textos de los libros nunca salen del dispositivo.
 */
import {existsSync, mkdirSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const originalWarning = process.emitWarning;
// node:sqlite es experimental en algunas versiones; el aviso no aporta nada al estudiante.
process.emitWarning = (warning, ...rest) => (String(warning).includes('SQLite') ? undefined : originalWarning.call(process, warning, ...rest));
const {DatabaseSync} = await import('node:sqlite');
process.emitWarning = originalWarning;

export function defaultLibraryPath() {
  const base = process.env.LOCALAPPDATA || path.join(os.homedir(), '.local', 'share');
  return path.join(base, 'RoadCode', 'library.sqlite');
}

/* IPYNB: cuadernos de cursos abiertos (p. ej. los de Carlos Alberto Álvarez Henao). Cada «página»
   de un cuaderno es una sección que empieza en un encabezado; `licencia` guarda su atribución. */
const DOCUMENT_TABLE = `(
  id INTEGER PRIMARY KEY,
  ruta TEXT NOT NULL UNIQUE,
  tamano INTEGER NOT NULL,
  mtime INTEGER NOT NULL,
  sha256 TEXT,
  formato TEXT NOT NULL CHECK (formato IN ('PDF', 'EPUB', 'IPYNB')),
  titulo TEXT,
  autor TEXT,
  temas TEXT NOT NULL DEFAULT '[]',
  estado TEXT NOT NULL CHECK (estado IN ('texto', 'escaneado', 'error')),
  paginas INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  indexado_en TEXT NOT NULL,
  licencia TEXT
)`;
const DOCUMENT_COLUMNS = 'id, ruta, tamano, mtime, sha256, formato, titulo, autor, temas, estado, paginas, error, indexado_en';
const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS documento ${DOCUMENT_TABLE};
CREATE TABLE IF NOT EXISTS capitulo (
  documento_id INTEGER NOT NULL REFERENCES documento(id) ON DELETE CASCADE,
  nivel INTEGER NOT NULL,
  titulo TEXT NOT NULL,
  pagina INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS capitulo_documento ON capitulo(documento_id, pagina);
CREATE TABLE IF NOT EXISTS pagina (
  id INTEGER PRIMARY KEY,
  documento_id INTEGER NOT NULL REFERENCES documento(id) ON DELETE CASCADE,
  numero INTEGER NOT NULL,
  capitulo TEXT,
  texto TEXT NOT NULL,
  UNIQUE (documento_id, numero)
);
CREATE VIRTUAL TABLE IF NOT EXISTS pagina_fts USING fts5(
  texto, capitulo, content = 'pagina', content_rowid = 'id', tokenize = 'unicode61 remove_diacritics 2'
);
CREATE TRIGGER IF NOT EXISTS pagina_ai AFTER INSERT ON pagina BEGIN
  INSERT INTO pagina_fts(rowid, texto, capitulo) VALUES (new.id, new.texto, new.capitulo);
END;
CREATE TRIGGER IF NOT EXISTS pagina_ad AFTER DELETE ON pagina BEGIN
  INSERT INTO pagina_fts(pagina_fts, rowid, texto, capitulo) VALUES ('delete', old.id, old.texto, old.capitulo);
END;
`;

/* Convierte texto libre en una consulta FTS5 segura: solo palabras, entre comillas. */
export function ftsQuery(text, mode = 'AND') {
  const words = String(text || '').normalize('NFC').match(/[\p{L}\p{N}_]{2,}/gu) || [];
  const unique = [...new Set(words.map(word => word.toLowerCase()))].slice(0, 8);
  return unique.map(word => '"' + word + '"').join(mode === 'OR' ? ' OR ' : ' ');
}

function parseTopics(raw) {
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value.filter(item => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

/* Índices creados antes de admitir cuadernos: se reconstruye la tabla documento conservando todas sus
   filas (procedimiento de SQLite para cambiar una restricción). Capítulos y páginas no se tocan. */
function migrate(db) {
  const row = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'documento'").get();
  if (!row || row.sql.includes("'IPYNB'")) return false;
  db.exec('PRAGMA foreign_keys = OFF');
  db.exec('BEGIN');
  try {
    db.exec(`CREATE TABLE documento_v2 ${DOCUMENT_TABLE};
      INSERT INTO documento_v2 (${DOCUMENT_COLUMNS}) SELECT ${DOCUMENT_COLUMNS} FROM documento;
      DROP TABLE documento;
      ALTER TABLE documento_v2 RENAME TO documento;`);
    if (db.prepare('PRAGMA foreign_key_check').all().length) throw Error('El índice quedaría con capítulos o páginas huérfanos.');
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
  return true;
}

export function openLibrary(file, {create = false} = {}) {
  if (!create && !existsSync(file)) return null;
  if (create) mkdirSync(path.dirname(file), {recursive: true});
  const db = new DatabaseSync(file, create ? {} : {readOnly: true});
  let migrated = false;
  if (create) {
    migrated = migrate(db);
    db.exec(SCHEMA);
  } else db.exec('PRAGMA query_only = ON;');

  function transaction(work) {
    db.exec('BEGIN');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  function upsertDocument(record, state, extra = {}) {
    const existing = db.prepare('SELECT id FROM documento WHERE ruta = ?').get(record.path);
    if (existing) db.prepare('DELETE FROM documento WHERE id = ?').run(existing.id);
    const result = db.prepare(`INSERT INTO documento (ruta, tamano, mtime, sha256, formato, titulo, autor, temas, estado, paginas, error, indexado_en, licencia)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      record.path, record.size, record.mtime, extra.sha256 ?? null, record.format, extra.title ?? null, extra.author ?? null,
      JSON.stringify(extra.topics ?? []), state, extra.pageCount ?? 0, extra.error ?? null, new Date().toISOString(), extra.license ?? null);
    return Number(result.lastInsertRowid);
  }

  return {
    unchanged(ruta, size, mtime) {
      const row = db.prepare('SELECT tamano, mtime, estado FROM documento WHERE ruta = ?').get(ruta);
      return Boolean(row && row.tamano === size && row.mtime === mtime && row.estado !== 'error');
    },
    store(record) {
      transaction(() => {
        const id = upsertDocument(record, record.state, {sha256: record.sha256, title: record.title, author: record.author,
          topics: record.topics, pageCount: record.pageCount, license: record.license});
        const insertChapter = db.prepare('INSERT INTO capitulo (documento_id, nivel, titulo, pagina) VALUES (?, ?, ?, ?)');
        for (const chapter of record.chapters) insertChapter.run(id, chapter.level, chapter.title, chapter.page);
        const insertPage = db.prepare('INSERT INTO pagina (documento_id, numero, capitulo, texto) VALUES (?, ?, ?, ?)');
        const tops = record.chapters.filter(chapter => chapter.level === 1);
        let pointer = -1;
        record.pages.forEach((text, index) => {
          const number = index + 1;
          while (pointer + 1 < tops.length && tops[pointer + 1].page <= number) pointer++;
          if (text) insertPage.run(id, number, pointer >= 0 ? tops[pointer].title : null, text);
        });
      });
    },
    storeError(record) {
      transaction(() => upsertDocument(record, 'error', {error: record.message}));
    },
    /* `keep`: prefijo de rutas que se conservan aunque no se hayan visto (fuente no disponible). */
    removeMissing(present, keep = '') {
      transaction(() => {
        for (const row of db.prepare('SELECT id, ruta FROM documento').all()) {
          if (keep && row.ruta.startsWith(keep)) continue;
          if (!present.has(row.ruta)) db.prepare('DELETE FROM documento WHERE id = ?').run(row.id);
        }
      });
    },
    status() {
      const row = db.prepare(`SELECT COUNT(*) AS documentos,
        SUM(estado = 'texto') AS conTexto, SUM(estado = 'escaneado') AS escaneados, SUM(estado = 'error') AS errores,
        SUM(CASE WHEN estado = 'texto' THEN paginas ELSE 0 END) AS paginas FROM documento`).get();
      return {documentos: row.documentos, conTexto: row.conTexto || 0, escaneados: row.escaneados || 0, errores: row.errores || 0, paginas: row.paginas || 0};
    },
    books() {
      return db.prepare(`SELECT d.id, d.titulo, d.autor, d.formato, d.temas, d.estado, d.paginas, d.licencia,
        (SELECT COUNT(*) FROM capitulo c WHERE c.documento_id = d.id AND c.nivel = 1) AS capitulos
        FROM documento d ORDER BY d.titulo COLLATE NOCASE`).all()
        .map(row => ({...row, temas: parseTopics(row.temas)}));
    },
    book(id) {
      const row = db.prepare('SELECT id, titulo, autor, formato, temas, estado, paginas, licencia FROM documento WHERE id = ?').get(id);
      if (!row) return null;
      const chapters = db.prepare('SELECT nivel, titulo, pagina FROM capitulo WHERE documento_id = ? ORDER BY pagina, nivel LIMIT 400').all(id);
      return {...row, temas: parseTopics(row.temas), capitulos: chapters};
    },
    /* Resultados variados: como mucho dos páginas por libro y fragmentos breves. */
    search(text, {limit = 8, topics = [], perBook = 2} = {}) {
      const run = mode => {
        const query = ftsQuery(text, mode);
        if (!query) return [];
        return db.prepare(`SELECT p.documento_id AS id, p.numero AS pagina, p.capitulo,
            snippet(pagina_fts, 0, '', '', ' … ', 26) AS fragmento, bm25(pagina_fts, 1.0, 3.0) AS score,
            d.titulo, d.autor, d.formato, d.temas, d.licencia
          FROM pagina_fts JOIN pagina p ON p.id = pagina_fts.rowid JOIN documento d ON d.id = p.documento_id
          WHERE pagina_fts MATCH ? ORDER BY score LIMIT 80`).all(query);
      };
      let rows = run('AND');
      if (rows.length < limit) rows = rows.concat(run('OR'));
      const wanted = topics.map(topic => topic.toLowerCase());
      const seen = new Map();
      const keys = new Set();
      const results = [];
      for (const row of rows) {
        // La colección puede tener el mismo libro repetido (otra copia u otro formato): se agrupa por título.
        const book = String(row.titulo || row.id).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        const key = book + ':' + row.pagina;
        if (keys.has(key)) continue;
        const rowTopics = parseTopics(row.temas);
        if (wanted.length && !rowTopics.some(topic => wanted.includes(topic.toLowerCase()))) continue;
        const count = seen.get(book) || 0;
        if (count >= perBook) continue;
        seen.set(book, count + 1);
        keys.add(key);
        results.push({id: row.id, titulo: row.titulo, autor: row.autor, formato: row.formato, temas: rowTopics, licencia: row.licencia,
          pagina: row.pagina, capitulo: row.capitulo, fragmento: String(row.fragmento || '').replace(/\s+/g, ' ').slice(0, 220)});
        if (results.length >= limit) break;
      }
      return results;
    },
    /* Identificador y huella de cada documento: lo usa tools/verify-references.mjs para localizar citas. */
    documentsBySha() {
      return db.prepare('SELECT id, sha256 FROM documento WHERE sha256 IS NOT NULL').all();
    },
    /* Texto de una página para dar contexto local al modelo. Nunca se envía fuera del equipo. */
    passage(id, page, max = 1400) {
      const row = db.prepare('SELECT texto FROM pagina WHERE documento_id = ? AND numero = ?').get(id, page);
      return row ? row.texto.replace(/\s+/g, ' ').slice(0, max) : '';
    },
    migrated,
    close() {
      db.close();
    }
  };
}
