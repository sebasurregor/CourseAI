/*
 * Perfiles de inferencia FAST, BALANCED y DEEP. Comparten modelo y ventana de contexto: cambiar
 * num_ctx entre peticiones obliga a Ollama a recargar el modelo (medido con npm run ai:bench), así que
 * solo varían el presupuesto de salida y cuánto historial y biblioteca acompañan a cada petición.
 * Los topes de salida duplican el máximo observado en el benchmark: no recortan respuestas normales y
 * cortan generaciones desbocadas.
 */
export const CONTEXT_WINDOW = 8192;

export const PROFILES = Object.freeze({
  fast: Object.freeze({id: 'fast', label: 'rápido', numPredict: 320, history: 2, historyItem: 600, passages: 1, passageChars: 500}),
  balanced: Object.freeze({id: 'balanced', label: 'equilibrado', numPredict: 640, history: 4, historyItem: 1000, passages: 2, passageChars: 700}),
  deep: Object.freeze({id: 'deep', label: 'a fondo', numPredict: 1024, history: 6, historyItem: 1500, passages: 3, passageChars: 900})
});

const FAST_MODES = new Set(['pista', 'recordar', 'preguntas']);
const LONG_CODE = {lines: 60, chars: 2500};

/* Elección automática. `requested` permite pedir otro perfil de forma explícita (por ejemplo, una
   revisión a fondo); un valor desconocido se ignora. */
export function pickProfile({task, mode, code = '', requested} = {}) {
  if (typeof requested === 'string' && Object.hasOwn(PROFILES, requested)) return PROFILES[requested];
  const source = String(code || '');
  const long = source.length > LONG_CODE.chars || source.split('\n').length > LONG_CODE.lines;
  if (task === 'review') return long ? PROFILES.deep : PROFILES.balanced;
  if (long) return PROFILES.deep;
  return FAST_MODES.has(mode) ? PROFILES.fast : PROFILES.balanced;
}
