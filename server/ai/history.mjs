/*
 * Historial de evaluaciones con IA por cuenta. Guarda solo el resultado de cada revisión (casos
 * superados y su origen, nivel, línea y explicación de la rúbrica y resumen), nunca el código ni los
 * fragmentos citados. Cada consulta filtra por el usuario de la sesión y se conservan las últimas 200
 * revisiones de cada persona.
 */
export const HISTORY_SCHEMA = `
CREATE TABLE IF NOT EXISTS ai_review (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL,
  passed INTEGER,
  total INTEGER,
  criterios JSONB NOT NULL,
  resumen TEXT NOT NULL,
  perfil TEXT NOT NULL,
  modelo TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_review_user ON ai_review (user_id, exercise_id, created_at DESC);
ALTER TABLE ai_review ADD COLUMN IF NOT EXISTS origen TEXT;
`;
const ORIGINS = new Set(['navegador', 'servidor']);
const KEEP = 200;
const EXERCISE_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function createReviewHistory(pool) {
  return {
    async migrate() {
      await pool.query(HISTORY_SCHEMA);
    },
    async add(userId, exerciseId, review, objective) {
      const criterios = review.criterios.map(({id, nivel, linea, explicacion}) => ({id, nivel, linea: linea ?? null, explicacion}));
      const origen = ORIGINS.has(objective?.origen) ? objective.origen : null;
      await pool.query(`INSERT INTO ai_review (user_id, exercise_id, passed, total, criterios, resumen, perfil, modelo, origen)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [userId, exerciseId, objective?.passed ?? null, objective?.total ?? null, JSON.stringify(criterios), review.resumen, review.perfil, review.modelo, origen]);
      await pool.query(`DELETE FROM ai_review WHERE user_id = $1 AND id NOT IN
        (SELECT id FROM ai_review WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT ${KEEP})`, [userId]);
    },
    async list(userId, exerciseId, limit = 20) {
      const filter = EXERCISE_ID.test(String(exerciseId || '')) ? exerciseId : null;
      const {rows} = await pool.query(`SELECT exercise_id, passed, total, origen, criterios, resumen, perfil, modelo, created_at FROM ai_review
        WHERE user_id = $1 AND ($2::text IS NULL OR exercise_id = $2) ORDER BY created_at DESC, id DESC LIMIT $3`,
      [userId, filter, Math.min(50, Math.max(1, limit))]);
      return rows.map(row => ({
        ejercicio: row.exercise_id, passed: row.passed, total: row.total, origen: row.origen, criterios: row.criterios,
        resumen: row.resumen, perfil: row.perfil, modelo: row.modelo, fecha: row.created_at.toISOString()
      }));
    }
  };
}
