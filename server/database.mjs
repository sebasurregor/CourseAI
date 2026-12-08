/*
 * Conexión con PostgreSQL.
 *   DATABASE_URL=postgres://… o postgresql://…   PostgreSQL real (Neon en producción).
 *   DATABASE_URL=pglite:.local/pglite             PostgreSQL embebido (PGlite) para desarrollo:
 *                                                 los datos quedan en esa carpeta, ignorada por Git.
 *   DATABASE_URL=pglite:memory                    base efímera para pruebas automáticas.
 * PGlite es una dependencia de desarrollo: escucha solo en 127.0.0.1 y en un puerto aleatorio.
 */
import path from 'node:path';
import pg from 'pg';

export async function connectDatabase(url, root) {
  if (url.startsWith('pglite:')) {
    const target = url.slice('pglite:'.length);
    let PGlite, PGLiteSocketServer;
    try {
      ({PGlite} = await import('@electric-sql/pglite'));
      ({PGLiteSocketServer} = await import('@electric-sql/pglite-socket'));
    } catch {
      throw Error('PGlite no está instalado. Ejecuta npm install (incluye dependencias de desarrollo) o usa una DATABASE_URL de PostgreSQL.');
    }
    const db = target === 'memory' ? await PGlite.create() : await PGlite.create(path.resolve(root, target));
    const server = new PGLiteSocketServer({db, port: 0, host: '127.0.0.1', maxConnections: 12});
    await server.start();
    const pool = new pg.Pool({connectionString: 'postgres://postgres@' + server.getServerConn() + '/postgres', max: 8});
    return {
      pool, kind: 'pglite',
      async close() {
        await pool.end().catch(() => {});
        await server.stop().catch(() => {});
        await db.close().catch(() => {});
      }
    };
  }
  if (!/^postgres(ql)?:\/\//.test(url)) throw Error('DATABASE_URL debe empezar por postgres://, postgresql:// o pglite:.');
  const pool = new pg.Pool({connectionString: url, max: 8, idleTimeoutMillis: 30000});
  await pool.query('SELECT 1');
  return {pool, kind: 'postgres', close: () => pool.end().catch(() => {})};
}
