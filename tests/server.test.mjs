/*
 * Pruebas de integración del servidor local con PostgreSQL embebido en memoria (PGlite):
 * cuentas reales con Better Auth, verificación de correo, recuperación, progreso por cuenta,
 * aislamiento entre usuarios, archivos estáticos, SQL y tutor con un Ollama simulado.
 * Ninguna prueba sale a Internet ni usa la base de datos de desarrollo.
 */
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import http from 'node:http';
import {createRequire} from 'node:module';
import os from 'node:os';
import path from 'node:path';
import {after, before, describe, test} from 'node:test';
import {createApp} from '../server/app.mjs';
import {loadConfig} from '../server/config.mjs';

const require = createRequire(import.meta.url);
const storage = require('../assets/js/storage.js');

const PASSWORD = 'una frase larga y segura';
const NEW_PASSWORD = 'otra frase distinta y larga';

/* Ollama simulado: responde en streaming al chat y con JSON a la revisión. */
function fakeOllama() {
  const calls = [];
  const impl = async (url, init = {}) => {
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({url: String(url), body});
    if (String(url).endsWith('/api/tags')) return Response.json({models: [{name: 'qwen2.5-coder:7b'}]});
    if (body?.format) {
      const content = JSON.stringify({resumen: 'Funciona.', bien: ['Nombres claros'], mejorar: ['Usa una función'], siguiente_paso: 'Prueba otro caso.', pregunta: '¿Qué pasa con una lista vacía?'});
      return Response.json({message: {role: 'assistant', content}, done: true});
    }
    const lines = ['Piensa ', 'en el ', 'bucle.'].map(text => JSON.stringify({message: {content: text}, done: false}) + '\n');
    lines.push(JSON.stringify({done: true}) + '\n');
    return new Response(new ReadableStream({start(controller) {
      for (const line of lines) controller.enqueue(new TextEncoder().encode(line));
      controller.close();
    }}), {headers: {'Content-Type': 'application/x-ndjson'}});
  };
  return {impl, calls};
}

let server, app, base, outbox, ollama;

async function start({ai = 'off'} = {}) {
  const srv = http.createServer((req, res) => handler(req, res));
  let handler = (req, res) => res.writeHead(503).end();
  await new Promise(resolve => srv.listen(0, '127.0.0.1', resolve));
  const port = srv.address().port;
  const config = loadConfig({
    PORT: String(port), DATABASE_URL: 'pglite:memory', BETTER_AUTH_SECRET: 'x'.repeat(40),
    MAIL_OUTBOX: outbox, AI_PROVIDER: ai, LIBRARY_DB: path.join(outbox, 'no-existe.sqlite')
  });
  ollama = fakeOllama();
  const instance = await createApp(config, {log: () => {}, fetchImpl: ollama.impl});
  handler = instance.handler;
  return {srv, instance, base: 'http://localhost:' + port};
}

/* Cliente con su propio almacén de cookies, como un navegador. */
function client() {
  const jar = new Map();
  async function call(pathname, {method = 'GET', body, origin = base, headers = {}, redirect = 'manual'} = {}) {
    const init = {method, redirect, headers: {...headers}};
    if (origin) init.headers.Origin = origin;
    if (jar.size) init.headers.Cookie = [...jar].map(([name, value]) => name + '=' + value).join('; ');
    if (body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    const res = await fetch(base + pathname, init);
    for (const cookie of res.headers.getSetCookie()) {
      const [pair] = cookie.split(';');
      const index = pair.indexOf('=');
      const name = pair.slice(0, index), value = pair.slice(index + 1);
      if (value === '' || /max-age=0/i.test(cookie)) jar.delete(name); else jar.set(name, value);
    }
    const type = res.headers.get('content-type') || '';
    const text = await res.text();
    const data = type.startsWith('application/json') && text ? JSON.parse(text) : text;
    return {status: res.status, data, headers: res.headers};
  }
  return {call, jar};
}

async function mailFor(email, kind, count = 1) {
  for (let i = 0; i < 100; i++) {
    const found = app.mailer.sent.filter(mail => mail.to === email && mail.kind === kind);
    if (found.length >= count) return found[count - 1];
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  throw Error('No llegó el correo de ' + kind + ' para ' + email);
}
const linkIn = mail => /https?:\/\/\S+/.exec(mail.text)[0];

const signup = (who, overrides = {}) => who.call('/api/auth/sign-up/email', {method: 'POST', body: {
  name: 'ana_dev', username: 'ana_dev', email: 'ana@example.com', password: PASSWORD, birthdate: '1995-04-10',
  callbackURL: '/?cuenta=verificada', ...overrides
}});

before(async () => {
  outbox = await mkdtemp(path.join(os.tmpdir(), 'roadcode-server-'));
  ({srv: server, instance: app, base} = await start({ai: 'ollama'}));
});

after(async () => {
  await app?.close();
  await new Promise(resolve => server?.close(resolve));
  await rm(outbox, {recursive: true, force: true});
});

describe('cuentas con Better Auth', () => {
  const ana = client();

  test('la salud del servidor informa de las cuentas sin exponer secretos', async () => {
    const {status, data} = await ana.call('/api/health');
    assert.equal(status, 200);
    assert.deepEqual({accounts: data.accounts, mail: data.mail, sql: data.sql}, {accounts: true, mail: 'local', sql: true});
    assert.ok(!JSON.stringify(data).includes('x'.repeat(40)));
  });

  test('el registro exige mayoría de edad, usuario válido y contraseña suficiente', async () => {
    const minor = await signup(client(), {birthdate: new Date().getFullYear() - 15 + '-01-01', username: 'peque', name: 'peque', email: 'peque@example.com'});
    assert.equal(minor.status, 400);
    assert.equal(minor.data.code, 'INVALID_SIGNUP');
    assert.match(minor.data.message, /18 años/);
    const shortPass = await signup(client(), {password: 'corta', username: 'otro_user', name: 'otro_user', email: 'otro@example.com'});
    assert.equal(shortPass.status, 400);
    const badUser = await signup(client(), {username: 'ñandú', name: 'ñandú', email: 'nandu@example.com'});
    assert.equal(badUser.status, 400);
  });

  test('crea la cuenta sin iniciar sesión, sin guardar la fecha ni devolver la contraseña', async () => {
    const res = await signup(ana);
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(res.data.token, null);
    assert.equal(res.data.user.username, 'ana_dev');
    assert.equal(res.data.user.emailVerified, false);
    const text = JSON.stringify(res.data);
    assert.ok(!text.includes(PASSWORD) && !text.includes('1995-04-10'));
    const {rows: [row]} = await app.pool.query('SELECT * FROM "user" WHERE email = $1', ['ana@example.com']);
    assert.ok(row && !JSON.stringify(row).includes('1995'));
    const {rows: [account]} = await app.pool.query('SELECT password FROM account WHERE "userId" = $1', [row.id]);
    assert.ok(account.password && account.password !== PASSWORD, 'la contraseña se guarda cifrada');
    const mail = await mailFor('ana@example.com', 'verificación');
    assert.ok(!mail.text.includes(PASSWORD));
  });

  test('un correo repetido no crea otra cuenta ni lo revela, pero avisa a su dueño', async () => {
    const email = await signup(client(), {username: 'ana_dos', name: 'ana_dos'});
    assert.equal(email.status, 200);
    assert.equal(email.data.token, null);
    const {rows} = await app.pool.query('SELECT username FROM "user" WHERE email = $1', ['ana@example.com']);
    assert.deepEqual(rows.map(row => row.username), ['ana_dev']);
    const warning = await mailFor('ana@example.com', 'aviso');
    assert.match(warning.text, /cuenta=entrar/);
  });

  test('un usuario repetido se rechaza', async () => {
    const user = await signup(client(), {email: 'ana2@example.com'});
    assert.equal(user.status, 400, JSON.stringify(user.data));
    assert.equal(user.data.code, 'USERNAME_IS_ALREADY_TAKEN');
  });

  test('limita los registros seguidos desde un mismo equipo', async () => {
    const res = await signup(client(), {username: 'spam_user', name: 'spam_user', email: 'spam@example.com'});
    assert.equal(res.status, 429);
  });

  test('sin verificar el correo no se puede iniciar sesión', async () => {
    const res = await ana.call('/api/auth/sign-in/email', {method: 'POST', body: {email: 'ana@example.com', password: PASSWORD}});
    assert.equal(res.status, 403);
    assert.equal(res.data.code, 'EMAIL_NOT_VERIFIED');
  });

  test('el enlace del correo verifica la cuenta y abre la sesión', async () => {
    const mail = await mailFor('ana@example.com', 'verificación');
    const link = new URL(linkIn(mail));
    assert.equal(link.origin, base);
    const res = await ana.call(link.pathname + link.search, {origin: null});
    assert.equal(res.status, 302);
    assert.match(res.headers.get('location'), /cuenta=verificada/);
    const session = await ana.call('/api/auth/get-session');
    assert.equal(session.data.user.emailVerified, true);
  });

  test('inicia sesión con correo o con usuario y rechaza contraseñas erróneas', async () => {
    const other = client();
    const wrong = await other.call('/api/auth/sign-in/email', {method: 'POST', body: {email: 'ana@example.com', password: 'no es la contraseña'}});
    assert.equal(wrong.status, 401);
    const byEmail = await other.call('/api/auth/sign-in/email', {method: 'POST', body: {email: 'ana@example.com', password: PASSWORD}});
    assert.equal(byEmail.status, 200);
    const byUser = await client().call('/api/auth/sign-in/username', {method: 'POST', body: {username: 'ana_dev', password: PASSWORD}});
    assert.equal(byUser.status, 200);
    assert.ok(!JSON.stringify(byUser.data).includes(PASSWORD));
  });

  test('restablece la contraseña con un enlace de un solo uso y cierra las sesiones', async () => {
    const forgot = client();
    const req = await forgot.call('/api/auth/request-password-reset', {method: 'POST', body: {email: 'ana@example.com', redirectTo: '/?cuenta=restablecer'}});
    assert.equal(req.status, 200);
    const mail = await mailFor('ana@example.com', 'recuperación');
    const link = new URL(linkIn(mail));
    const redirect = await forgot.call(link.pathname + link.search, {origin: null});
    assert.equal(redirect.status, 302);
    const target = new URL(redirect.headers.get('location'), base);
    assert.equal(target.searchParams.get('cuenta'), 'restablecer');
    const token = target.searchParams.get('token');
    assert.ok(token);
    const reset = await forgot.call('/api/auth/reset-password', {method: 'POST', body: {newPassword: NEW_PASSWORD, token}});
    assert.equal(reset.status, 200, JSON.stringify(reset.data));
    const again = await forgot.call('/api/auth/reset-password', {method: 'POST', body: {newPassword: PASSWORD, token}});
    assert.notEqual(again.status, 200, 'el enlace solo sirve una vez');
    const oldSession = await ana.call('/api/auth/get-session');
    assert.equal(oldSession.data, null, 'las sesiones anteriores se cierran');
    const old = await client().call('/api/auth/sign-in/email', {method: 'POST', body: {email: 'ana@example.com', password: PASSWORD}});
    assert.equal(old.status, 401);
    const fresh = await ana.call('/api/auth/sign-in/email', {method: 'POST', body: {email: 'ana@example.com', password: NEW_PASSWORD}});
    assert.equal(fresh.status, 200);
  });

  test('pedir recuperación para un correo desconocido no revela si existe', async () => {
    const res = await client().call('/api/auth/request-password-reset', {method: 'POST', body: {email: 'nadie@example.com', redirectTo: '/?cuenta=restablecer'}});
    assert.equal(res.status, 200);
  });
});

describe('progreso por cuenta', () => {
  const ana = client();
  const beto = client();
  const state = () => {
    const value = storage.createDefaultState();
    value.notes = 'Repasar bucles';
    return value;
  };

  before(async () => {
    const signin = await ana.call('/api/auth/sign-in/username', {method: 'POST', body: {username: 'ana_dev', password: NEW_PASSWORD}});
    assert.equal(signin.status, 200);
    // El límite de registros por equipo ya se agotó en las pruebas anteriores: la cuenta se crea desde el servidor.
    await app.auth.api.signUpEmail({body: {name: 'beto_dev', username: 'beto_dev', email: 'beto@example.com', password: PASSWORD, birthdate: '1990-01-01'}});
    const link = new URL(linkIn(await mailFor('beto@example.com', 'verificación')));
    const verified = await beto.call(link.pathname + link.search, {origin: null});
    assert.equal(verified.status, 302);
  });

  test('sin sesión no hay acceso', async () => {
    const res = await client().call('/api/progress');
    assert.equal(res.status, 401);
  });

  test('guarda, detecta conflictos y nunca sobrescribe en silencio', async () => {
    const empty = await ana.call('/api/progress');
    assert.deepEqual(empty.data, {revision: 0, updatedAt: null, state: null, summary: null});
    const first = await ana.call('/api/progress', {method: 'PUT', body: {baseRevision: 0, state: state()}});
    assert.equal(first.status, 200, JSON.stringify(first.data));
    assert.equal(first.data.revision, 1);
    const stale = await ana.call('/api/progress', {method: 'PUT', body: {baseRevision: 0, state: storage.createDefaultState()}});
    assert.equal(stale.status, 409);
    assert.equal(stale.data.revision, 1);
    assert.equal(stale.data.state.notes, 'Repasar bucles', 'el conflicto devuelve la versión guardada');
    const second = await ana.call('/api/progress', {method: 'PUT', body: {baseRevision: 1, state: state()}});
    assert.equal(second.data.revision, 2);
    const activity = await ana.call('/api/progress/activity');
    assert.ok(activity.data.items.some(item => item.kind === 'primer_guardado'));
  });

  test('cada cuenta solo ve su propio avance', async () => {
    const own = await beto.call('/api/progress');
    assert.equal(own.status, 200);
    assert.equal(own.data.revision, 0);
    const write = await beto.call('/api/progress', {method: 'PUT', body: {baseRevision: 0, state: storage.createDefaultState()}});
    assert.equal(write.data.revision, 1);
    const anaAgain = await ana.call('/api/progress');
    assert.equal(anaAgain.data.revision, 2);
    assert.equal(anaAgain.data.state.notes, 'Repasar bucles');
  });

  test('rechaza escrituras sin origen propio y avances manipulados', async () => {
    const noOrigin = await ana.call('/api/progress', {method: 'PUT', origin: null, body: {baseRevision: 2, state: state()}});
    assert.equal(noOrigin.status, 403);
    const foreign = await ana.call('/api/progress', {method: 'PUT', origin: 'https://evil.example', body: {baseRevision: 2, state: state()}});
    assert.equal(foreign.status, 403);
    const bad = await ana.call('/api/progress', {method: 'PUT', body: {baseRevision: 2, state: {schemaVersion: 4, lessons: 'x'}}});
    assert.equal(bad.status, 422);
  });
});

describe('archivos estáticos', () => {
  test('sirve la academia con CSP y bloquea archivos privados', async () => {
    const page = await fetch(base + '/');
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    await page.text();
    for (const blocked of ['/.env', '/.env.example', '/server/app.mjs', '/docs/PROJECT_HANDOFF.md', '/package.json', '/assets/../.env', '/assets/%2e%2e/server/app.mjs', '/.git/config']) {
      const res = await fetch(base + blocked);
      assert.equal(res.status, 404, blocked);
      await res.text();
    }
  });
});

describe('SQL de las lecciones', () => {
  test('ejecuta consultas en una base aislada', async () => {
    const res = await client().call('/api/sql/run', {method: 'POST', body: {setup: 'CREATE TABLE t(x INTEGER); INSERT INTO t VALUES (1),(2);', query: 'SELECT SUM(x) AS total FROM t;'}});
    assert.equal(res.status, 200);
    assert.match(res.data.output, /total\n3/);
  });
  test('exige el origen de la aplicación', async () => {
    const res = await client().call('/api/sql/run', {method: 'POST', origin: null, body: {query: 'SELECT 1;'}});
    assert.equal(res.status, 403);
  });
});

describe('tutor con Ollama simulado', () => {
  test('el estado consulta los modelos instalados', async () => {
    const res = await client().call('/api/ai/status');
    assert.equal(res.status, 200);
    assert.ok(ollama.calls.some(call => call.url.endsWith('/api/tags')));
  });

  test('el chat llega por partes y no envía datos fuera del equipo', async () => {
    const res = await client().call('/api/ai/chat', {method: 'POST', body: {mode: 'pista', message: '¿Cómo recorro una lista?', lessonId: 'variables'}});
    assert.equal(res.status, 200);
    const events = res.data.trim().split('\n').map(line => JSON.parse(line));
    assert.equal(events.at(-1).type, 'done');
    assert.equal(events.filter(event => event.type === 'text').map(event => event.text).join(''), 'Piensa en el bucle.');
    assert.ok(ollama.calls.every(call => call.url.startsWith('http://127.0.0.1:11434')));
  });

  test('limita el tamaño de la pregunta', async () => {
    const res = await client().call('/api/ai/chat', {method: 'POST', body: {mode: 'pista', message: 'a'.repeat(1300)}});
    assert.equal(res.status, 413);
  });

  test('la revisión devuelve comentarios estructurados', async () => {
    const res = await client().call('/api/ai/review', {method: 'POST', body: {exerciseId: 'insignia', code: 'nombre = input()\nprint(nombre)', results: {passed: 1, total: 2}}});
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(res.data.resumen, 'Funciona.');
    assert.deepEqual(res.data.mejorar, ['Usa una función']);
  });

  test('la biblioteca personal responde que falta el índice', async () => {
    const res = await client().call('/api/library/status');
    assert.equal(res.status, 404);
  });
});
