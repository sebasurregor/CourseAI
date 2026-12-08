/*
 * Progreso por cuenta. Se guarda el mismo documento validado que exporta la aplicación
 * (storage.js), con número de revisión para detectar conflictos entre dispositivos: el servidor
 * nunca sobrescribe una versión más reciente sin que la persona lo decida en la revisión.
 * Cada consulta filtra por el usuario de la sesión: nadie puede leer ni escribir otra cuenta.
 */
import {createRequire} from 'node:module';
import {HttpError, readJson, sendJson} from './http.mjs';

const require = createRequire(import.meta.url);
const storage = require('../assets/js/storage.js');

export const PROGRESS_SCHEMA = `
CREATE TABLE IF NOT EXISTS learner_progress (
  user_id TEXT PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  schema_version INTEGER NOT NULL,
  data JSONB NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS learner_activity (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('primer_guardado', 'sincronizacion', 'reemplazo')),
  revision INTEGER NOT NULL,
  resumen JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS learner_activity_user ON learner_activity (user_id, created_at DESC);
`;

export async function migrateProgress(pool) {
  await pool.query(PROGRESS_SCHEMA);
}

function present(row) {
  if (!row) return {revision: 0, updatedAt: null, state: null, summary: null};
  const state = storage.migrateState(row.data);
  return {revision: row.revision, updatedAt: row.updated_at.toISOString(), state, summary: storage.summarizeState(state)};
}

export function progressRoutes({pool}) {
  async function current(userId) {
    const {rows} = await pool.query('SELECT data, revision, updated_at FROM learner_progress WHERE user_id = $1', [userId]);
    return rows[0];
  }
  async function get(req, res, user) {
    sendJson(res, 200, present(await current(user.id)));
  }
  async function put(req, res, user) {
    const body = await readJson(req, 768 * 1024);
    if (!body || typeof body !== 'object' || !Number.isInteger(body.baseRevision) || body.baseRevision < 0) {
      throw new HttpError(400, 'Falta la revisión de partida.');
    }
    const reason = body.reason === 'reemplazo' ? 'reemplazo' : 'sincronizacion';
    let state;
    try {
      state = storage.migrateState(body.state);
    } catch (error) {
      throw new HttpError(422, error.reason === 'version' ? 'La versión del avance es incompatible.' : 'El avance no tiene un formato válido.');
    }
    const summary = storage.summarizeState(state);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      let saved;
      if (body.baseRevision === 0) {
        ({rows: [saved]} = await client.query(`INSERT INTO learner_progress (user_id, schema_version, data, revision)
          VALUES ($1, $2, $3, 1) ON CONFLICT (user_id) DO NOTHING RETURNING revision, updated_at`, [user.id, state.schemaVersion, state]));
      } else {
        ({rows: [saved]} = await client.query(`UPDATE learner_progress SET data = $3, schema_version = $2, revision = revision + 1, updated_at = now()
          WHERE user_id = $1 AND revision = $4 RETURNING revision, updated_at`, [user.id, state.schemaVersion, state, body.baseRevision]));
      }
      if (!saved) {
        await client.query('ROLLBACK');
        const latest = await current(user.id);
        sendJson(res, 409, {error: 'El avance de tu cuenta cambió en otro dispositivo. Revisa las dos versiones antes de continuar.', ...present(latest)});
        return;
      }
      const kind = body.baseRevision === 0 ? 'primer_guardado' : reason;
      const {rows: [last]} = await client.query(`SELECT created_at FROM learner_activity WHERE user_id = $1 AND kind = 'sincronizacion'
        ORDER BY created_at DESC LIMIT 1`, [user.id]);
      if (kind !== 'sincronizacion' || !last || Date.now() - last.created_at.getTime() > 15 * 60 * 1000) {
        await client.query('INSERT INTO learner_activity (user_id, kind, revision, resumen) VALUES ($1, $2, $3, $4)', [user.id, kind, saved.revision, summary]);
      }
      await client.query('COMMIT');
      sendJson(res, 200, {revision: saved.revision, updatedAt: saved.updated_at.toISOString(), summary});
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }
  async function activity(req, res, user) {
    const {rows} = await pool.query(`SELECT kind, revision, resumen, created_at FROM learner_activity WHERE user_id = $1
      ORDER BY created_at DESC LIMIT 20`, [user.id]);
    sendJson(res, 200, {items: rows.map(row => ({kind: row.kind, revision: row.revision, summary: row.resumen, at: row.created_at.toISOString()}))});
  }
  return {get, put, activity};
}
