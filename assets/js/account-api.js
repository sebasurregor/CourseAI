/* Cliente de la API de cuentas del servidor local (server/) y reglas de sincronización, sin interfaz.
   - Las contraseñas solo viajan en la petición al servidor: no se guardan ni se registran aquí.
   - El progreso nunca se sobrescribe en silencio: `decide` solo sincroniza sola cuando uno de los
     dos lados no tiene cambios nuevos; en cualquier otro caso pide una revisión a la persona.
   - En localStorage solo se guarda el vínculo de sincronización (id de cuenta, revisión y huella),
     nunca datos personales ni credenciales. Ese vínculo se valida al leerlo. */
const accountApi = (() => {
  const LINK_KEY = 'miRoadmapCuentaV1';
  const VERIFIED_URL = '/?cuenta=verificada';
  const RESET_URL = '/?cuenta=restablecer';

  const MESSAGES = {
    NETWORK: 'No se pudo conectar con el servidor. Comprueba que sigue abierto (npm start) y vuelve a intentarlo.',
    RATE: 'Demasiados intentos seguidos. Espera unos minutos y vuelve a intentarlo.',
    INVALID_EMAIL_OR_PASSWORD: 'El correo o la contraseña no coinciden. Revisa ambos o recupera tu contraseña.',
    INVALID_USERNAME_OR_PASSWORD: 'El usuario o la contraseña no coinciden. Revisa ambos o recupera tu contraseña.',
    EMAIL_NOT_VERIFIED: 'Primero confirma tu correo. Te enviamos un enlace nuevo.',
    USERNAME_IS_ALREADY_TAKEN: 'Ese nombre de usuario ya está en uso. Prueba con otro.',
    INVALID_USERNAME: 'Usa solo letras sin tilde, números, punto, guion o guion bajo.',
    USERNAME_TOO_SHORT: 'Usa al menos 3 caracteres.',
    USERNAME_TOO_LONG: 'Usa como máximo 24 caracteres.',
    PASSWORD_TOO_SHORT: 'La contraseña es demasiado corta. Usa al menos 12 caracteres.',
    PASSWORD_TOO_LONG: 'La contraseña es demasiado larga. Usa como máximo 128 caracteres.',
    INVALID_EMAIL: 'Introduce una dirección de correo válida, por ejemplo nombre@correo.com.',
    INVALID_TOKEN: 'El enlace caducó o ya se usó. Pide uno nuevo.',
    TOKEN_EXPIRED: 'El enlace caducó. Pide uno nuevo.',
    FAILED_TO_CREATE_USER: 'No se pudo crear la cuenta. Vuelve a intentarlo en unos minutos.',
    UNKNOWN: 'Algo salió mal en el servidor. Vuelve a intentarlo.'
  };
  const FIELD_OF = {
    USERNAME_IS_ALREADY_TAKEN: 'username', INVALID_USERNAME: 'username', USERNAME_TOO_SHORT: 'username', USERNAME_TOO_LONG: 'username',
    PASSWORD_TOO_SHORT: 'password', PASSWORD_TOO_LONG: 'password', INVALID_EMAIL: 'email'
  };

  class ApiError extends Error {
    constructor(status, code, message, {fields = {}, data = null} = {}) {
      super(message);
      this.status = status;
      this.code = code;
      this.fields = fields;
      this.data = data;
    }
  }

  /* Traduce cualquier respuesta de error (Better Auth o rutas propias) a un mensaje en español. */
  function toError(status, data) {
    const code = typeof data?.code === 'string' ? data.code : '';
    if (status === 429) return new ApiError(429, 'RATE', MESSAGES.RATE, {data});
    if (code === 'INVALID_SIGNUP' && data.fields && typeof data.fields === 'object') {
      const fields = Object.fromEntries(Object.entries(data.fields).filter(([key, value]) => /^[a-z]+$/.test(key) && typeof value === 'string'));
      return new ApiError(status, code, Object.values(fields)[0] || String(data.message || MESSAGES.UNKNOWN), {fields, data});
    }
    if (MESSAGES[code]) {
      const fields = FIELD_OF[code] ? {[FIELD_OF[code]]: MESSAGES[code]} : {};
      return new ApiError(status, code, MESSAGES[code], {fields, data});
    }
    // Las rutas propias del servidor ya responden en español ({error}).
    const own = typeof data?.error === 'string' ? data.error : '';
    return new ApiError(status, code || 'HTTP_' + status, own || MESSAGES.UNKNOWN, {data});
  }

  async function request(path, {method = 'GET', body} = {}) {
    let response;
    try {
      response = await fetch(path, {
        method, credentials: 'same-origin', cache: 'no-store',
        headers: body === undefined ? {} : {'Content-Type': 'application/json'},
        body: body === undefined ? undefined : JSON.stringify(body)
      });
    } catch {
      throw new ApiError(0, 'NETWORK', MESSAGES.NETWORK);
    }
    const text = await response.text().catch(() => '');
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    if (!response.ok) throw toError(response.status, data);
    return data;
  }

  const api = {
    health: () => request('/api/health'),
    session: () => request('/api/auth/get-session'),
    signUp: ({username, email, birthdate, password}) => request('/api/auth/sign-up/email', {method: 'POST', body: {
      name: username.trim(), username: username.trim(), email: email.trim(), birthdate, password, callbackURL: VERIFIED_URL
    }}),
    signIn: ({identifier, password}) => {
      const id = identifier.trim();
      return id.includes('@')
        ? request('/api/auth/sign-in/email', {method: 'POST', body: {email: id, password, callbackURL: VERIFIED_URL}})
        : request('/api/auth/sign-in/username', {method: 'POST', body: {username: id, password, callbackURL: VERIFIED_URL}});
    },
    signOut: () => request('/api/auth/sign-out', {method: 'POST', body: {}}),
    resendVerification: email => request('/api/auth/send-verification-email', {method: 'POST', body: {email: email.trim(), callbackURL: VERIFIED_URL}}),
    requestReset: email => request('/api/auth/request-password-reset', {method: 'POST', body: {email: email.trim(), redirectTo: RESET_URL}}),
    resetPassword: (token, newPassword) => request('/api/auth/reset-password', {method: 'POST', body: {token, newPassword}}),
    getProgress: () => request('/api/progress'),
    putProgress: (baseRevision, state, reason) => request('/api/progress', {method: 'PUT', body: {baseRevision, state, reason}}),
    activity: () => request('/api/progress/activity'),
    // Biblioteca personal: el servidor solo la ofrece en este mismo equipo (loopback).
    libraryStatus: () => request('/api/library/status'),
    libraryBooks: () => request('/api/library/books'),
    libraryBook: id => request('/api/library/books/' + encodeURIComponent(String(id))),
    librarySearch: (q, temas = []) => request('/api/library/search?' + new URLSearchParams({q: String(q).slice(0, 200), temas: temas.join(',')}))
  };

  /* Texto canónico (claves ordenadas): PostgreSQL reordena las claves JSONB y el orden no debe
     hacer creer que el avance cambió. */
  function canonical(value) {
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    if (value && typeof value === 'object') {
      return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
    }
    return JSON.stringify(value);
  }
  async function fingerprint(state) {
    const bytes = new TextEncoder().encode(canonical(state));
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  }
  /* Sin lecciones, ejercicios, lecturas, borradores, diagnóstico, perfil ni notas. */
  function isEmpty(summary) {
    if (!summary) return true;
    return !summary.lessons && !summary.verified && !summary.readings && !summary.courses && !summary.drafts &&
      !summary.diagnostic && !summary.notes && (summary.profile === 'not_started' || !summary.profile);
  }

  function readLink(storage) {
    try {
      const raw = storage.getItem(LINK_KEY);
      if (!raw) return null;
      const link = JSON.parse(raw);
      const valid = link && typeof link === 'object' && typeof link.userId === 'string' && /^[\w-]{1,100}$/.test(link.userId) &&
        Number.isInteger(link.revision) && link.revision >= 0 && typeof link.hash === 'string' && /^[0-9a-f]{64}$/.test(link.hash) &&
        (link.at === null || (typeof link.at === 'string' && !Number.isNaN(Date.parse(link.at))));
      return valid ? {userId: link.userId, revision: link.revision, hash: link.hash, at: link.at} : null;
    } catch {
      return null;
    }
  }
  function writeLink(storage, link) {
    try {
      storage.setItem(LINK_KEY, JSON.stringify({userId: link.userId, revision: link.revision, hash: link.hash, at: link.at || null}));
      return true;
    } catch {
      return false;
    }
  }

  /* Qué hacer al comparar este navegador con la cuenta.
       synced: ya coinciden · push: subir cambios locales · pull: traer la versión de la cuenta
       wait: los dos están vacíos · upload-review: la cuenta está vacía y aquí hay avance (preguntar)
       conflict: los dos cambiaron, o se vaciaría uno de los lados (preguntar). */
  function decide({link, userId, localHash, remoteHash, localEmpty, remoteEmpty, remoteRevision}) {
    const linked = Boolean(link) && link.userId === userId;
    if (remoteRevision === 0) {
      if (localEmpty) return 'wait';
      // Vinculado con la cuenta vacía: el avance se hizo después de vincular, no es una importación.
      return linked && link.revision === 0 ? 'push' : 'upload-review';
    }
    if (remoteHash === localHash) return 'synced';
    if (!linked) return localEmpty ? 'pull' : 'conflict';
    const localChanged = link.hash !== localHash;
    if (remoteRevision === link.revision) {
      if (!localChanged) return 'synced';
      return localEmpty && !remoteEmpty ? 'conflict' : 'push';
    }
    if (remoteRevision > link.revision && !localChanged) return 'pull';
    return 'conflict';
  }

  return {LINK_KEY, MESSAGES, ApiError, toError, api, canonical, fingerprint, isEmpty, readLink, writeLink, decide};
})();
if (typeof window !== 'undefined') {
  window.RoadmapApp = window.RoadmapApp || {};
  window.RoadmapApp.accountApi = accountApi;
}
if (typeof module !== 'undefined' && module.exports) module.exports = accountApi;
