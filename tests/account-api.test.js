/* Reglas de sincronización de la cuenta (assets/js/account-api.js): nunca reemplazar en silencio. */
const test = require('node:test');
const assert = require('node:assert/strict');
const accountApi = require('../assets/js/account-api.js');

const {decide, canonical, fingerprint, isEmpty, readLink, writeLink, toError, LINK_KEY} = accountApi;
const H = c => c.repeat(64);
const memory = (initial = {}) => {
  const data = new Map(Object.entries(initial));
  return {getItem: key => data.has(key) ? data.get(key) : null, setItem: (key, value) => data.set(key, String(value))};
};

test('decide solo sincroniza sola cuando un lado no tiene cambios nuevos', () => {
  const link = {userId: 'u1', revision: 3, hash: H('a')};
  const base = {userId: 'u1', link, localEmpty: false, remoteEmpty: false};
  assert.equal(decide({...base, localHash: H('a'), remoteHash: H('a'), remoteRevision: 3}), 'synced');
  assert.equal(decide({...base, localHash: H('b'), remoteHash: H('a'), remoteRevision: 3}), 'push');
  assert.equal(decide({...base, localHash: H('a'), remoteHash: H('c'), remoteRevision: 4}), 'pull');
  assert.equal(decide({...base, localHash: H('b'), remoteHash: H('c'), remoteRevision: 4}), 'conflict');
  // Un navegador vaciado (reinicio) nunca vacía la cuenta sin preguntar.
  assert.equal(decide({...base, localEmpty: true, localHash: H('e'), remoteHash: H('a'), remoteRevision: 3}), 'conflict');
});

test('decide pregunta antes de subir avance local a una cuenta vacía', () => {
  const base = {userId: 'u1', localHash: H('b'), remoteHash: null, remoteRevision: 0, remoteEmpty: true};
  assert.equal(decide({...base, link: null, localEmpty: false}), 'upload-review');
  assert.equal(decide({...base, link: null, localEmpty: true}), 'wait');
  assert.equal(decide({...base, link: {userId: 'u1', revision: 0, hash: H('e')}, localEmpty: false}), 'push');
  assert.equal(decide({...base, link: {userId: 'otra', revision: 0, hash: H('e')}, localEmpty: false}), 'upload-review');
});

test('sin vínculo con esta cuenta: trae la cuenta si aquí no hay nada y si no, pregunta', () => {
  const base = {userId: 'u1', link: {userId: 'otra', revision: 9, hash: H('a')}, remoteHash: H('c'), remoteRevision: 2, remoteEmpty: false};
  assert.equal(decide({...base, localHash: H('e'), localEmpty: true}), 'pull');
  assert.equal(decide({...base, localHash: H('b'), localEmpty: false}), 'conflict');
  assert.equal(decide({...base, localHash: H('c'), localEmpty: false}), 'synced');
});

test('la huella no depende del orden de las claves', async () => {
  assert.equal(canonical({b: 1, a: {d: [2, {f: 1, e: 0}], c: null}}), '{"a":{"c":null,"d":[2,{"e":0,"f":1}]},"b":1}');
  assert.equal(await fingerprint({x: 1, y: 2}), await fingerprint({y: 2, x: 1}));
  assert.notEqual(await fingerprint({x: 1}), await fingerprint({x: 2}));
  assert.match(await fingerprint({}), /^[0-9a-f]{64}$/);
});

test('isEmpty reconoce un avance sin datos', () => {
  const empty = {lessons: 0, verified: 0, readings: 0, courses: 0, drafts: 0, diagnostic: 0, profile: 'not_started', notes: 0};
  assert.equal(isEmpty(empty), true);
  assert.equal(isEmpty(null), true);
  assert.equal(isEmpty({...empty, notes: 4}), false);
  assert.equal(isEmpty({...empty, profile: 'completed'}), false);
});

test('el vínculo guardado se valida como contenido no confiable', () => {
  const good = {userId: 'u_1', revision: 2, hash: H('a'), at: '2026-12-08T10:00:00.000Z'};
  const store = memory();
  assert.equal(writeLink(store, good), true);
  assert.deepEqual(readLink(store), good);
  for (const bad of ['no es json', '{}', JSON.stringify({...good, revision: -1}), JSON.stringify({...good, hash: 'x'}),
    JSON.stringify({...good, userId: '<script>'}), JSON.stringify({...good, at: 'ayer'}), JSON.stringify([good])]) {
    assert.equal(readLink(memory({[LINK_KEY]: bad})), null, bad);
  }
  const throwing = {getItem() { throw Error('bloqueado'); }, setItem() { throw Error('bloqueado'); }};
  assert.equal(readLink(throwing), null);
  assert.equal(writeLink(throwing, good), false);
});

test('los errores del servidor se traducen al español y a su campo', () => {
  assert.match(toError(401, {code: 'INVALID_EMAIL_OR_PASSWORD'}).message, /no coinciden/);
  const taken = toError(400, {code: 'USERNAME_IS_ALREADY_TAKEN'});
  assert.deepEqual(Object.keys(taken.fields), ['username']);
  assert.match(toError(429, {}).message, /Demasiados intentos/);
  const signup = toError(400, {code: 'INVALID_SIGNUP', message: 'x', fields: {birthdate: 'Necesitas tener 18 años o más.', 'mal campo': 'x', email: 3}});
  assert.deepEqual(signup.fields, {birthdate: 'Necesitas tener 18 años o más.'});
  assert.equal(toError(503, {error: 'Las cuentas no están activadas.'}).message, 'Las cuentas no están activadas.');
  assert.match(toError(500, {message: 'Internal'}).message, /Algo salió mal/);
});
