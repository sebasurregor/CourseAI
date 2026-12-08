/* Cuenta: formularios accesibles para crear cuenta, iniciar sesión y recuperar la contraseña.
   Diseño propio adaptado a Soft Light. El servidor y la autenticación administrada siguen
   pendientes de aprobación, así que aquí solo se valida en el navegador: no se crean cuentas
   simuladas, no se envía nada y no se guarda nada. La contraseña solo existe en su campo
   mientras se escribe y se borra al enviar; nunca va a localStorage, al perfil ni a la consola. */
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
    const v = value.trim();
    if (!v) return 'Escribe un nombre de usuario.';
    if (v.length < 3 || v.length > 24) return 'Usa entre 3 y 24 caracteres.';
    if (!USER.test(v)) return 'Empieza con una letra o un número y usa solo letras sin tilde, números, punto, guion o guion bajo.';
    return '';
  }
  function email(value = '') {
    const v = value.trim();
    if (!v) return 'Escribe tu correo electrónico.';
    if (v.length > 254 || !EMAIL.test(v)) return 'Introduce una dirección de correo válida, por ejemplo nombre@correo.com.';
    return '';
  }
  function birthdate(value = '', today = new Date()) {
    if (!value) return 'Indica tu fecha de nacimiento.';
    const age = ageOn(value, today);
    if (age === null) return 'Introduce una fecha válida.';
    if (age < 0) return 'La fecha no puede ser posterior a hoy.';
    if (age > 120) return 'Revisa el año de nacimiento.';
    if (age < ADULT) return 'Necesitas tener 18 años o más para crear una cuenta.';
    return '';
  }
  /* Longitud y casos evidentes, sin reglas arbitrarias de composición: se aceptan frases,
     espacios, emojis, pegado y gestores de contraseñas. */
  function newPassword(value = '', {username: user = '', email: mail = ''} = {}) {
    if (!value) return 'Crea una contraseña.';
    const length = [...value].length;
    if (length < MIN_PASSWORD) return 'Usa al menos ' + MIN_PASSWORD + ' caracteres. Te faltan ' + (MIN_PASSWORD - length) + '.';
    if (length > MAX_PASSWORD) return 'Usa como máximo ' + MAX_PASSWORD + ' caracteres.';
    const lower = value.toLowerCase();
    if ((user.trim() && lower === user.trim().toLowerCase()) || (mail.trim() && lower === mail.trim().toLowerCase()))
      return 'La contraseña no puede ser igual a tu usuario o a tu correo.';
    if (/^(.)\1+$/u.test(value)) return 'Evita repetir un solo carácter. Prueba con una frase que puedas recordar.';
    return '';
  }
  const only = errors => Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
  return {
    MIN_PASSWORD, MAX_PASSWORD, ADULT, ageOn,
    validateSignup: (values, today = new Date()) => only({
      username: username(values.username), email: email(values.email),
      birthdate: birthdate(values.birthdate, today), password: newPassword(values.password, values)
    }),
    validateLogin: values => only({
      identifier: (values.identifier || '').trim() ? '' : 'Escribe tu usuario o tu correo.',
      password: values.password ? '' : 'Escribe tu contraseña.'
    }),
    validateRecovery: values => only({email: email(values.email)})
  };
})();

function mountAccount(root) {
  if (!root) return;
  const pad = n => String(n).padStart(2, '0');
  const now = new Date();
  const today = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + path + '</svg>';
  const field = ({form, name, label, type = 'text', autocomplete, hint = '', attrs = ''}) => {
    const id = 'acc-' + form + '-' + name;
    const described = (hint ? id + '-hint ' : '') + id + '-error';
    const control = '<input id="' + id + '" name="' + name + '" type="' + type + '" autocomplete="' + autocomplete + '" aria-describedby="' + described + '" ' + attrs + '>' +
      (type === 'password' ? '<button type="button" class="pw-toggle" aria-controls="' + id + '" aria-pressed="false">Mostrar</button>' : '');
    return '<div class="account-field" data-field="' + name + '"><label for="' + id + '">' + label + '</label>' +
      (hint ? '<p class="field-hint" id="' + id + '-hint">' + hint + '</p>' : '') +
      '<div class="field-control' + (type === 'password' ? ' has-toggle' : '') + '">' + control + '</div>' +
      '<p class="field-error" id="' + id + '-error" hidden></p></div>';
  };
  root.innerHTML =
    '<div class="account-card surface">' +
      '<header class="account-head"><span class="account-icon">' + icon('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>') + '</span>' +
        '<div><h2 id="accountHeading">Tu cuenta</h2><p>Guarda tu progreso en la nube y continúa desde cualquier dispositivo.</p></div>' +
        '<span class="account-badge">Modo local</span></header>' +
      '<p class="account-note">' + icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>') +
        '<span>Las cuentas en la nube aún no están activadas: falta aprobar el servidor y el servicio de autenticación. Mientras tanto, tu progreso sigue guardándose en este navegador y este formulario no envía nada.</span></p>' +
      '<div class="account-tabs" role="tablist" aria-label="Acceso a tu cuenta">' +
        '<button type="button" role="tab" id="acc-tab-signup" aria-selected="true" aria-controls="acc-signup">Crear cuenta</button>' +
        '<button type="button" role="tab" id="acc-tab-login" aria-selected="false" aria-controls="acc-login" tabindex="-1">Iniciar sesión</button>' +
      '</div>' +
      '<form id="acc-signup" class="account-form" role="tabpanel" aria-labelledby="acc-tab-signup" data-kind="signup" novalidate>' +
        field({form: 'signup', name: 'username', label: 'Nombre de usuario', autocomplete: 'username', hint: 'Entre 3 y 24 caracteres: letras, números, punto, guion o guion bajo.', attrs: 'maxlength="24" autocapitalize="off" spellcheck="false"'}) +
        field({form: 'signup', name: 'email', label: 'Correo electrónico', type: 'email', autocomplete: 'email', hint: 'Te enviaremos un enlace para verificarlo.', attrs: 'inputmode="email" autocapitalize="off" spellcheck="false"'}) +
        field({form: 'signup', name: 'birthdate', label: 'Fecha de nacimiento', type: 'date', autocomplete: 'bday', hint: 'Debes tener 18 años o más.', attrs: 'min="1900-01-01" max="' + today + '"'}) +
        field({form: 'signup', name: 'password', label: 'Contraseña', type: 'password', autocomplete: 'new-password', hint: 'Al menos ' + accountRules.MIN_PASSWORD + ' caracteres. Una frase larga es segura y fácil de recordar; puedes pegarla o usar tu gestor de contraseñas.', attrs: 'maxlength="' + accountRules.MAX_PASSWORD * 2 + '"'}) +
        '<button class="btn primary account-submit" type="submit">Crear cuenta</button>' +
        '<p class="account-legal">Al crear una cuenta confirmas que tienes 18 años o más. La edad se comprobará también en el servidor.</p>' +
      '</form>' +
      '<form id="acc-login" class="account-form" role="tabpanel" aria-labelledby="acc-tab-login" data-kind="login" novalidate hidden>' +
        field({form: 'login', name: 'identifier', label: 'Usuario o correo', autocomplete: 'username', attrs: 'autocapitalize="off" spellcheck="false"'}) +
        field({form: 'login', name: 'password', label: 'Contraseña', type: 'password', autocomplete: 'current-password'}) +
        '<button type="button" class="account-link" data-account-recover>¿Olvidaste tu contraseña?</button>' +
        '<button class="btn primary account-submit" type="submit">Iniciar sesión</button>' +
      '</form>' +
      '<form id="acc-recovery" class="account-form" data-kind="recovery" aria-labelledby="acc-recovery-title" novalidate hidden>' +
        '<button type="button" class="account-link back" data-account-back>← Volver a iniciar sesión</button>' +
        '<h3 id="acc-recovery-title">Recuperar contraseña</h3>' +
        '<p class="field-hint">Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.</p>' +
        field({form: 'recovery', name: 'email', label: 'Correo electrónico', type: 'email', autocomplete: 'email', attrs: 'inputmode="email" autocapitalize="off" spellcheck="false"'}) +
        '<button class="btn primary account-submit" type="submit">Enviar enlace</button>' +
      '</form>' +
      '<div class="account-result" role="status" aria-live="polite"></div>' +
    '</div>';

  const forms = {signup: root.querySelector('#acc-signup'), login: root.querySelector('#acc-login'), recovery: root.querySelector('#acc-recovery')};
  const tabs = [...root.querySelectorAll('[role=tab]')];
  const result = root.querySelector('.account-result');
  const validate = {signup: accountRules.validateSignup, login: accountRules.validateLogin, recovery: accountRules.validateRecovery};

  const clearPasswords = () => root.querySelectorAll('input[type=password], input[data-password]').forEach(input => {
    input.value = '';
    if (input.dataset.password) { input.type = 'password'; delete input.dataset.password; }
  });
  root.querySelectorAll('.pw-toggle').forEach(toggle => toggle.setAttribute('aria-label', 'Mostrar contraseña'));
  function resetToggles() {
    root.querySelectorAll('.pw-toggle').forEach(toggle => { toggle.textContent = 'Mostrar'; toggle.setAttribute('aria-pressed', 'false'); toggle.setAttribute('aria-label', 'Mostrar contraseña'); });
  }
  function clearErrors(form) {
    form.querySelectorAll('.account-field').forEach(box => setError(box, ''));
    delete form.dataset.submitted;
  }
  function setError(box, message) {
    const input = box.querySelector('input'), error = box.querySelector('.field-error');
    error.textContent = message;
    error.hidden = !message;
    box.classList.toggle('invalid', !!message);
    if (message) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }
  function shake(box) {
    const control = box.querySelector('.field-control');
    control.classList.remove('shake');
    void control.offsetWidth;
    control.classList.add('shake');
  }
  function show(view) {
    const kind = view === 'recovery' ? 'login' : view;
    tabs.forEach(tab => {
      const on = tab.getAttribute('aria-controls') === 'acc-' + kind;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    Object.entries(forms).forEach(([name, form]) => { form.hidden = name !== view; if (name !== view) clearErrors(form); });
    clearPasswords();
    resetToggles();
    result.replaceChildren();
    result.className = 'account-result';
  }
  function report(tone, title, lines) {
    const strong = document.createElement('strong');
    strong.textContent = title;
    const body = document.createElement('div');
    body.append(strong, ...lines.map(parts => {
      const p = document.createElement('p');
      parts.forEach(part => {
        if (typeof part === 'string') p.append(part);
        else { const b = document.createElement('b'); b.textContent = part.value; p.append(b); }
      });
      return p;
    }));
    result.replaceChildren(body);
    result.className = 'account-result ' + tone;
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => show(tab.getAttribute('aria-controls').slice(4)));
    tab.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[next].focus();
      tabs[next].click();
    });
  });
  root.querySelector('[data-account-recover]').addEventListener('click', () => {
    show('recovery');
    forms.recovery.querySelector('input').focus();
  });
  root.querySelector('[data-account-back]').addEventListener('click', () => {
    show('login');
    tabs[1].focus();
  });
  root.addEventListener('click', e => {
    const toggle = e.target.closest('.pw-toggle');
    if (!toggle) return;
    const input = root.querySelector('#' + toggle.getAttribute('aria-controls'));
    const reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    if (reveal) input.dataset.password = '1'; else delete input.dataset.password;
    toggle.textContent = reveal ? 'Ocultar' : 'Mostrar';
    toggle.setAttribute('aria-pressed', String(reveal));
    toggle.setAttribute('aria-label', reveal ? 'Ocultar contraseña' : 'Mostrar contraseña');
  });

  Object.values(forms).forEach(form => {
    const kind = form.dataset.kind;
    const values = () => Object.fromEntries(new FormData(form));
    // Tras el primer intento, cada campo se revalida mientras se corrige.
    form.addEventListener('input', e => {
      if (!form.dataset.submitted) return;
      const box = e.target.closest('.account-field');
      if (box) setError(box, validate[kind](values())[box.dataset.field] || '');
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      form.dataset.submitted = '1';
      const data = values();
      const errors = validate[kind](data);
      form.querySelectorAll('.account-field').forEach(box => setError(box, errors[box.dataset.field] || ''));
      const invalid = form.querySelector('.account-field.invalid');
      if (invalid) {
        result.replaceChildren();
        result.className = 'account-result';
        if (errors.password) shake(form.querySelector('[data-field=password]'));
        invalid.querySelector('input').focus();
        return;
      }
      clearPasswords();
      resetToggles();
      if (kind === 'signup') {
        report('ready', 'Tus datos cumplen los requisitos', [
          ['Usuario ', {value: data.username.trim()}, ' · correo ', {value: data.email.trim()}, ' · mayor de 18 años.'],
          ['La cuenta todavía no se ha creado: se activará cuando apruebes el servidor y el servicio de autenticación. Entonces te enviaremos un correo para verificar la dirección. No se guardó ningún dato y la contraseña se borró del formulario.']
        ]);
      } else if (kind === 'login') {
        report('info', 'El inicio de sesión aún no está disponible', [
          ['Las cuentas en la nube se activarán cuando se apruebe el servidor. Tu progreso local sigue disponible en este navegador.']
        ]);
      } else {
        report('info', 'La recuperación aún no está disponible', [
          ['Cuando se active el servidor, recibirás en ', {value: data.email.trim()}, ' un enlace de un solo uso para crear una contraseña nueva.']
        ]);
      }
    });
  });
}

if (typeof document !== 'undefined') mountAccount(document.getElementById('accountPanel'));
if (typeof module !== 'undefined' && module.exports) module.exports = accountRules;
