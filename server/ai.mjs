/*
 * Punto de entrada del servicio de IA (Tutor y AI Reviewer). La implementación vive en server/ai/:
 *   index.mjs     servicio: perfiles, streaming, caché, cola, cancelación y precarga
 *   ollama.mjs    proveedor local (127.0.0.1); otro proveedor implementa status, preload y generate
 *   profiles.mjs  perfiles FAST, BALANCED y DEEP
 *   context.mjs   lección, ejercicio, escalera de pistas y fragmentos breves de la biblioteca
 *   review.mjs    rúbrica, validación y coherencia con las pruebas automáticas
 *   scheduler.mjs cola acotada, una petición activa por persona y caché LRU
 *   history.mjs   historial de evaluaciones por cuenta
 * El análisis estático del Reviewer vive en server/analysis/ (Python ast, sin ejecutar el código).
 * Ningún dato sale del equipo: el proveedor externo no existe hasta que la persona lo autorice.
 */
export {AI_LIMITS, MODES, PROFILES, PROMPT_VERSION, createAi} from './ai/index.mjs';
