/*
 * Enrutador del servidor local: archivos estáticos de la academia + API.
 *   /api/auth/*        Better Auth (cuentas, verificación de correo, recuperación)
 *   /api/progress      progreso de la cuenta con control de revisiones
 *   /api/sql/run       ejecución aislada de SQL para las lecciones
 *   /api/ai/*          tutor, revisor, precarga e historial de evaluaciones (solo este equipo, salvo AI_ALLOW_REMOTE)
 *   /api/library/*     índice privado de libros (solo este equipo)
 */
import {randomBytes} from 'node:crypto';
import {fromNodeHeaders, toNodeHandler} from 'better-auth/node';
import {AI_LIMITS, createAi} from './ai.mjs';
import {createReviewHistory} from './ai/history.mjs';
import {createStaticAnalyzer} from './analysis/static.mjs';
import {CLIENT_IP_HEADER, createAuth} from './auth.mjs';
import {connectDatabase} from './database.mjs';
import {HttpError, createRateLimiter, isLoopback, readJson, sameOrigin, securityHeaders, sendJson} from './http.mjs';
import {openLibrary} from './library.mjs';
import {createMailer} from './mailer.mjs';
import {migrateProgress, progressRoutes} from './progress.mjs';
import {runSql} from './sql-runner.mjs';
import {verifyExercise} from './verify.mjs';
import {serveStatic} from './static.mjs';

export async function createApp(config, {log = console.log, fetchImpl = fetch, analyzer} = {}) {
  const notes = [];
  const mailer = createMailer(config.mail, {log});
  let pool = null;
  let database = null;
  let auth = null;
  let history = null;
  if (config.databaseURL) {
    let secret = config.secret;
    if (!secret) {
      if (config.production) throw Error('Falta BETTER_AUTH_SECRET: las cuentas no pueden activarse en producción sin un secreto.');
      secret = randomBytes(32).toString('base64url');
      notes.push('Sin BETTER_AUTH_SECRET: se usa un secreto temporal y las sesiones se cerrarán al reiniciar.');
    }
    try {
      database = await connectDatabase(config.databaseURL, config.root);
      pool = database.pool;
      pool.on('error', () => log('Se perdió una conexión con PostgreSQL; se reintentará en la siguiente petición.'));
      auth = await createAuth({pool, config: {...config, secret}, mailer});
      await migrateProgress(pool);
      history = createReviewHistory(pool);
      await history.migrate();
      if (database.kind === 'pglite') notes.push('Base de datos: PostgreSQL embebido (PGlite) para desarrollo.');
    } catch (error) {
      notes.push('No se pudo conectar con PostgreSQL (' + String(error.message || error).split('\n')[0].slice(0, 160) + '). Las cuentas quedan desactivadas.');
      await database?.close();
      database = null;
      pool = null;
      auth = null;
      history = null;
    }
  } else {
    notes.push('Sin DATABASE_URL: las cuentas y el guardado en la nube están desactivados. El resto de la academia funciona.');
  }
  let library = null;
  try {
    library = openLibrary(config.library.file);
  } catch {
    notes.push('No se pudo abrir el índice de libros en ' + config.library.file + '.');
  }
  // Los ejercicios de SQL se verifican en el servidor con el mismo ejecutor aislado de /api/sql/run.
  // Análisis estático del Reviewer: Python ast en un subproceso, sin ejecutar el código del estudiante.
  const staticAnalyzer = analyzer !== undefined ? analyzer : createStaticAnalyzer(config.analysis ?? {});
  const ai = createAi(config.ai, {library, fetchImpl, verify: config.sql.enabled ? verifyExercise : null, analyzer: staticAnalyzer});
  // La primera búsqueda con el disco frío tarda segundos: se calienta el índice al arrancar.
  if (library && ai.enabled) setTimeout(() => { try { library.search('programming', {limit: 1}); } catch { /* sin índice útil */ } }, 1500).unref();
  const authHandler = auth ? toNodeHandler(auth) : null;
  const progress = pool ? progressRoutes({pool}) : null;
  const sqlLimiter = createRateLimiter({windowMs: 60000, max: 60});
  const aiLimiter = createRateLimiter({windowMs: 5 * 60000, max: 30});
  const preloadLimiter = createRateLimiter({windowMs: 60000, max: 6});

  async function sessionUser(req) {
    if (!auth) return null;
    const session = await auth.api.getSession({headers: fromNodeHeaders(req.headers)});
    return session?.user?.emailVerified ? session.user : null;
  }
  async function requireUser(req) {
    if (!auth) throw new HttpError(503, 'Las cuentas no están activadas en este servidor.');
    const user = await sessionUser(req);
    if (!user) throw new HttpError(401, 'Inicia sesión para continuar.');
    return user;
  }
  function requireLocal(req, what) {
    if (!isLoopback(req)) throw new HttpError(403, what + ' solo está disponible en el equipo donde se ejecuta el servidor.');
  }
  /* Devuelve la persona con sesión (o null en este equipo sin cuenta) y la clave que aísla su caché y sus límites. */
  async function requireAiAccess(req) {
    const user = await sessionUser(req);
    if (!isLoopback(req) && !(config.ai.allowRemote && user)) throw new HttpError(403, 'El tutor solo está disponible en este equipo o con una sesión iniciada.');
    return {user, key: user ? 'u:' + user.id : 'ip:' + (req.socket.remoteAddress || 'desconocida')};
  }
  function requireSameOrigin(req) {
    if (!sameOrigin(req, config.trustedOrigins)) throw new HttpError(403, 'Origen no permitido.');
  }

  async function api(req, res, url) {
    const path = url.pathname;
    const method = req.method;
    if (path === '/api/health' && method === 'GET') {
      sendJson(res, 200, {ok: true, accounts: Boolean(auth), mail: mailer.mode, ai: {enabled: ai.enabled}, library: Boolean(library) && isLoopback(req), sql: config.sql.enabled});
      return;
    }
    if (path.startsWith('/api/auth/')) {
      if (!authHandler) throw new HttpError(503, 'Las cuentas no están activadas en este servidor. Configura DATABASE_URL (consulta docs/CUENTAS_Y_OLLAMA.md).');
      // Better Auth limita intentos por IP: se usa la dirección real de la conexión.
      req.headers[CLIENT_IP_HEADER] = req.socket.remoteAddress || 'desconocida';
      await authHandler(req, res);
      return;
    }
    if (path === '/api/progress') {
      if (!progress) throw new HttpError(503, 'El guardado en la nube no está activado en este servidor.');
      const user = await requireUser(req);
      if (method === 'GET') return progress.get(req, res, user);
      if (method === 'PUT') { requireSameOrigin(req); return progress.put(req, res, user); }
      throw new HttpError(405, 'Método no permitido.');
    }
    if (path === '/api/progress/activity' && method === 'GET') {
      if (!progress) throw new HttpError(503, 'El guardado en la nube no está activado en este servidor.');
      return progress.activity(req, res, await requireUser(req));
    }
    if (path === '/api/sql/run' && method === 'POST') {
      if (!config.sql.enabled) throw new HttpError(503, 'La ejecución de SQL está desactivada en este servidor.');
      requireSameOrigin(req);
      if (!isLoopback(req) && !await sessionUser(req)) throw new HttpError(401, 'Inicia sesión para ejecutar SQL.');
      if (!sqlLimiter(req.socket.remoteAddress)) throw new HttpError(429, 'Demasiadas ejecuciones seguidas. Espera un minuto.');
      const body = await readJson(req, 64 * 1024);
      sendJson(res, 200, await runSql({setup: body?.setup ?? '', query: body?.query ?? ''}));
      return;
    }
    if (path === '/api/ai/status' && method === 'GET') {
      await requireAiAccess(req);
      sendJson(res, 200, await ai.status());
      return;
    }
    if (path === '/api/ai/preload' && method === 'POST') {
      requireSameOrigin(req);
      const {key} = await requireAiAccess(req);
      if (!ai.enabled) return sendJson(res, 200, {loaded: false});
      if (!preloadLimiter(key)) return sendJson(res, 200, {loaded: false, skipped: true});
      try {
        sendJson(res, 200, await ai.preload());
      } catch (error) {
        sendJson(res, 200, {loaded: false, error: aiMessage(error)});
      }
      return;
    }
    if (path === '/api/ai/reviews' && method === 'GET') {
      const user = await requireUser(req);
      if (!history) throw new HttpError(503, 'El historial de evaluaciones necesita la base de datos de cuentas.');
      sendJson(res, 200, {items: await history.list(user.id, url.searchParams.get('exerciseId'))});
      return;
    }
    if ((path === '/api/ai/chat' || path === '/api/ai/review') && method === 'POST') {
      if (!ai.enabled) throw new HttpError(503, 'El tutor con IA está desactivado. Sigue la guía docs/CUENTAS_Y_OLLAMA.md para conectarlo con Ollama.');
      requireSameOrigin(req);
      const {user, key} = await requireAiAccess(req);
      if (!aiLimiter(key)) throw new HttpError(429, 'Has hecho muchas consultas seguidas. Espera unos minutos.');
      if (ai.saturated()) return sendJson(res, 503, {error: 'El tutor está atendiendo muchas consultas a la vez. Inténtalo de nuevo en unos segundos.', retryAfter: 10}, {'Retry-After': '10'});
      const body = await readJson(req, 32 * 1024);
      const review = path === '/api/ai/review';
      let prepared = null;
      if (!review) {
        if (String(body?.message || '').length > AI_LIMITS.message) throw new HttpError(413, 'La pregunta supera los ' + AI_LIMITS.message + ' caracteres.');
        prepared = ai.buildChat(body || {}); // valida antes de abrir el flujo y se reutiliza
      }
      const controller = new AbortController();
      res.on('close', () => { if (!res.writableFinished) controller.abort(); });
      // La cabecera se envía con el primer evento: un error de validación previo sigue siendo un 400 en JSON.
      let started = false;
      const write = data => {
        if (!started) {
          started = true;
          res.writeHead(200, {'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no'});
        }
        res.write(JSON.stringify(data) + '\n');
      };
      try {
        if (review) {
          let objective = null;
          let fresh = false;
          const result = await ai.review({exerciseId: body?.exerciseId, code: body?.code, results: body?.results, profile: body?.profile}, {
            signal: controller.signal, user: key,
            onEvent: event => {
              if (event.type === 'meta') objective = event.objective;
              if (event.type === 'result') fresh = !event.cached;
              write(event);
            }
          });
          if (user && history && fresh) await history.add(user.id, body.exerciseId, result, objective).catch(error => log('No se pudo guardar el historial de evaluaciones: ' + String(error?.message || error).slice(0, 160)));
          write({type: 'done'});
        } else {
          const result = await ai.chat(body, {
            signal: controller.signal, user: key, prepared,
            onMeta: meta => write({type: 'meta', ...meta}), onText: text => write({type: 'text', text}), onQueue: position => write({type: 'queue', position})
          });
          write({type: 'done', truncated: result.truncated});
        }
      } catch (error) {
        if (!started) throw error;
        if (!controller.signal.aborted) write({type: 'error', message: aiMessage(error)});
      }
      res.end();
      return;
    }
    if (path.startsWith('/api/library/') && method === 'GET') {
      requireLocal(req, 'La biblioteca personal');
      if (!library) throw new HttpError(404, 'Todavía no hay índice de libros. Ejecuta: npm run library:index');
      if (path === '/api/library/status') return sendJson(res, 200, library.status());
      if (path === '/api/library/books') return sendJson(res, 200, {items: library.books()});
      const match = /^\/api\/library\/books\/(\d{1,7})$/.exec(path);
      if (match) {
        const book = library.book(Number(match[1]));
        if (!book) throw new HttpError(404, 'Libro no encontrado.');
        return sendJson(res, 200, book);
      }
      if (path === '/api/library/search') {
        const q = String(url.searchParams.get('q') || '').slice(0, 200);
        const topics = String(url.searchParams.get('temas') || '').split(',').map(t => t.trim()).filter(Boolean).slice(0, 5);
        return sendJson(res, 200, {items: q.trim() ? library.search(q, {limit: 10, topics}) : []});
      }
    }
    throw new HttpError(404, 'Ruta no encontrada.');
  }

  function aiMessage(error) {
    if (error?.name === 'AbortError') return 'Se canceló porque iniciaste otra consulta.';
    if (error?.name === 'TimeoutError') return 'El modelo tardó demasiado en responder. Prueba con una pregunta más corta o con un modelo más ligero.';
    if (error?.cause?.code === 'ECONNREFUSED' || /fetch failed/i.test(error?.message)) return 'No se pudo conectar con Ollama en ' + config.ai.url + '. Ábrelo (o ejecuta «ollama serve») y vuelve a intentarlo.';
    return String(error?.message || 'Error del tutor.').slice(0, 300);
  }

  async function handler(req, res) {
    securityHeaders(res);
    let url;
    try {
      url = new URL(req.url, 'http://localhost');
    } catch {
      res.writeHead(400).end();
      return;
    }
    try {
      if (url.pathname.startsWith('/api/')) {
        await api(req, res, url);
        return;
      }
      if ((req.method === 'GET' || req.method === 'HEAD') && await serveStatic(req, res, config.root, url.pathname)) return;
      res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'}).end('No encontrado');
    } catch (error) {
      if (res.headersSent) {
        res.end();
        return;
      }
      if (error instanceof HttpError) {
        sendJson(res, error.status, {error: error.message, ...error.extra});
        return;
      }
      const status = Number.isInteger(error?.status) ? error.status : 500;
      if (status >= 500 && status !== 502) log('Error interno en ' + req.method + ' ' + url.pathname + ': ' + String(error?.message || error).split('\n')[0].slice(0, 200));
      sendJson(res, status, {error: status === 500 ? 'Error interno del servidor.' : status === 502 ? aiMessage(error) : String(error.message).slice(0, 300)});
    }
  }

  async function close() {
    library?.close();
    await database?.close();
  }

  return {handler, close, notes, mailer, auth, pool, library, ai};
}
