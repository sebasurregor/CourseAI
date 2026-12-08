/* Reglas de la cuenta compartidas por el navegador y el servidor (server/auth.mjs).
   El navegador las usa para orientar mientras se escribe; el servidor las vuelve a aplicar,
   porque la validación del cliente puede saltarse. Sin reglas arbitrarias de composición:
   se aceptan frases, espacios, emojis, pegado y gestores de contraseñas. */
const accountRules = (() => {
  const MIN_PASSWORD = 12, MAX_PASSWORD = 128, ADULT = 18;
  const USER = /^[A-Za-z0-9][A-Za-z0-9._-]{2,23}$/;
  const EMAIL = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)*\.[A-Za-z]{2,}$/;

  /* Edad cumplida en la fecha local `today`. null si la fecha no existe (p. ej. 2010-02-30). */
  function ageOn(birthdate, today = new Date()) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthdate || '');
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3];
    const date = new Date(Date.UTC(y, mo - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
    const ty = today.getFullYear(), tm = today.getMonth() + 1, td = today.getDate();
    return ty - y - (tm < mo || (tm === mo && td < d) ? 1 : 0);
  }
  function username(value = '') {
    const v = String(value).trim();
    if (!v) return 'Escribe un nombre de usuario.';
    if (v.length < 3 || v.length > 24) return 'Usa entre 3 y 24 caracteres.';
    if (!USER.test(v)) return 'Empieza con una letra o un número y usa solo letras sin tilde, números, punto, guion o guion bajo.';
    return '';
  }
  function email(value = '') {
    const v = String(value).trim();
    if (!v) return 'Escribe tu correo electrónico.';
    if (v.length > 254 || !EMAIL.test(v)) return 'Introduce una dirección de correo válida, por ejemplo nombre@correo.com.';
    return '';
  }
  function birthdate(value = '', today = new Date()) {
    if (!value) return 'Indica tu fecha de nacimiento.';
    const age = ageOn(String(value), today);
    if (age === null) return 'Introduce una fecha válida.';
    if (age < 0) return 'La fecha no puede ser posterior a hoy.';
    if (age > 120) return 'Revisa el año de nacimiento.';
    if (age < ADULT) return 'Necesitas tener 18 años o más para crear una cuenta.';
    return '';
  }
  function newPassword(value = '', {username: user = '', email: mail = ''} = {}) {
    if (typeof value !== 'string' || !value) return 'Crea una contraseña.';
    const length = [...value].length;
    if (length < MIN_PASSWORD) return 'Usa al menos ' + MIN_PASSWORD + ' caracteres. Te faltan ' + (MIN_PASSWORD - length) + '.';
    if (length > MAX_PASSWORD) return 'Usa como máximo ' + MAX_PASSWORD + ' caracteres.';
    const lower = value.toLowerCase();
    if ((String(user).trim() && lower === String(user).trim().toLowerCase()) || (String(mail).trim() && lower === String(mail).trim().toLowerCase()))
      return 'La contraseña no puede ser igual a tu usuario o a tu correo.';
    if (/^(.)\1+$/u.test(value)) return 'Evita repetir un solo carácter. Prueba con una frase que puedas recordar.';
    return '';
  }
  const only = errors => Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
  return {
    MIN_PASSWORD, MAX_PASSWORD, ADULT, ageOn,
    username, email,
    validateSignup: (values, today = new Date()) => only({
      username: username(values.username), email: email(values.email),
      birthdate: birthdate(values.birthdate, today), password: newPassword(values.password, values)
    }),
    validateLogin: values => only({
      identifier: String(values.identifier || '').trim() ? '' : 'Escribe tu usuario o tu correo.',
      password: values.password ? '' : 'Escribe tu contraseña.'
    }),
    validateRecovery: values => only({email: email(values.email)}),
    validateReset: values => only({
      password: newPassword(values.password),
      confirm: !values.confirm ? 'Repite la contraseña nueva.' : values.confirm !== values.password ? 'Las dos contraseñas no coinciden.' : ''
    })
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = accountRules;
