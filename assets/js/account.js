/* Cuenta: sección propia (fuera de Perfil) para crear la cuenta, iniciar sesión, confirmar el correo,
   recuperar la contraseña y sincronizar el avance con el servidor local (server/).
   Diseño inspirado en las referencias de Figma: pantalla partida (ilustración + formulario) para
   los formularios y tarjeta centrada sobre un fondo suave para los estados y la cuenta abierta.
   - Todo texto variable se inserta con textContent; los iconos son cadenas fijas.
   - Las contraseñas solo existen en su campo mientras se escriben y se borran tras cada envío.
   - El avance nunca se reemplaza en silencio: si los dos lados cambiaron, se pide una revisión. */
(() => {
  if (typeof document === 'undefined') return;
  const rules = accountRules;
  const {api, MESSAGES, fingerprint, isEmpty, readLink, writeLink, decide} = accountApi;
  const SYNC_DELAY = 3000;

  const ICONS = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="m3 3 18 18M10.6 5.1Q11.3 5 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.3 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.9-1.3M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    cloud: '<path d="M7 18h10.5a4 4 0 0 0 .4-8A6 6 0 0 0 6.3 9.6 4.2 4.2 0 0 0 7 18z"/>',
    check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.2v.3"/>',
    server: '<rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/><path d="M8 7.5h.01M8 16.5h.01"/>',
    compare: '<path d="M7 3v18M17 3v18M3 7l4-4 4 4M13 17l4 4 4-4"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3M14 9l2 2"/>',
    sync: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>'
  };
  function icon(name, className = 'acc-ico') {
    const span = document.createElement('span');
    span.className = className;
    span.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICONS[name] + '</svg>';
    return span;
  }
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === null || value === undefined || value === false) continue;
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key === 'hidden') node.hidden = true;
      else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? '' : String(value));
    }
    for (const child of children.flat()) if (child !== null && child !== undefined && child !== false) node.append(child);
    return node;
  }
  const code = text => el('code', {text});

  const dateFormat = new Intl.DateTimeFormat('es', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
  const relative = new Intl.RelativeTimeFormat('es', {numeric: 'auto'});
  function when(iso) {
    if (!iso) return '';
    const time = Date.parse(iso);
    if (Number.isNaN(time)) return '';
    const minutes = Math.round((time - Date.now()) / 60000);
    if (Math.abs(minutes) < 1) return 'hace un momento';
    if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute');
    if (Math.abs(minutes) < 60 * 24) return relative.format(Math.round(minutes / 60), 'hour');
    return dateFormat.format(time);
  }

  function mount({root, mini, chip, currentState, applyState, exportBackup, summarize, toast, showView}) {
    const view = root.closest('.view');
    const store = (() => { try { return window.localStorage; } catch { return null; } })();
    let health = null;
    let user = null;
    let screen = {name: 'loading'};
    let review = null; // {kind: 'upload'|'conflict', remote}
    let remoteSummary = null;
    let activity = null;
    let sync = {status: 'off', at: null};
    let timer = null;
    let running = null;
    let again = false;
    let resendAt = 0;

    const body = el('div', {class: 'acc-body'});
    root.replaceChildren(
      el('div', {class: 'page-nav'}, el('button', {type: 'button', class: 'back-pill', 'data-app-back': true, hidden: true, text: '← Volver'}),
        el('span', {class: 'page-context', text: 'Mi espacio'})),
      body
    );

    /* ---------- Estado de sincronización (pastilla, tarjeta de Perfil y barra superior) ---------- */
    const STATUS = {
      off: ['alert', 'Cuentas no disponibles', 'Tu avance se guarda en este navegador.'],
      'signed-out': ['user', 'Sin sesión', 'Tu avance se guarda solo en este navegador.'],
      checking: ['sync', 'Comprobando…', 'Comparando este navegador con tu cuenta.'],
      saving: ['sync', 'Guardando…', 'Enviando los últimos cambios a tu cuenta.'],
      pending: ['cloud', 'Cambios por guardar', 'Se guardarán en tu cuenta en unos segundos.'],
      synced: ['check', 'Sincronizado', 'Tu avance está guardado en tu cuenta.'],
      wait: ['cloud', 'Lista para guardar', 'Tu avance se guardará en la cuenta en cuanto avances.'],
      offline: ['alert', 'Sin conexión', 'No se pudo contactar con el servidor. Se reintentará con el próximo cambio.'],
      review: ['compare', 'Revisión pendiente', 'Elige qué avance conservar antes de seguir sincronizando.']
    };
    function setSync(status, at = sync.at) {
      sync = {status, at};
      renderChrome();
      root.querySelectorAll('[data-acc-sync]').forEach(renderSyncPill);
    }
    function renderSyncPill(container) {
      const [name, title, detail] = STATUS[sync.status] || STATUS.off;
      const ago = sync.status === 'synced' && sync.at ? ' · ' + when(sync.at) : '';
      container.replaceChildren(
        el('span', {class: 'acc-pill is-' + sync.status}, icon(name), el('span', {text: title + ago})),
        el('p', {class: 'acc-sync-detail', text: detail})
      );
    }
    function renderChrome() {
      if (chip) {
        const label = user ? user.username || user.name : health?.accounts ? 'Entrar' : 'Cuenta';
        const avatar = user ? el('span', {class: 'acc-chip-avatar', 'aria-hidden': 'true', text: (label[0] || '?').toUpperCase()}) : icon('user', 'acc-chip-avatar');
        chip.replaceChildren(avatar, el('span', {class: 'acc-chip-label', text: label}));
        chip.setAttribute('aria-label', user ? 'Tu cuenta: ' + label + '. ' + (STATUS[sync.status] || STATUS.off)[1] : 'Cuenta: iniciar sesión o crear una cuenta');
        chip.classList.toggle('needs-review', sync.status === 'review');
      }
      if (mini) {
        const [name, title, detail] = STATUS[user ? sync.status : health?.accounts ? 'signed-out' : 'off'];
        mini.replaceChildren(el('div', {class: 'acc-mini surface'},
          icon(name, 'acc-mini-icon'),
          el('div', {class: 'acc-mini-copy'},
            el('h2', {id: 'accountHeading', text: 'Cuenta y sincronización'}),
            el('p', {text: user ? (user.username || user.name) + ' · ' + title + '. ' + detail : detail})),
          el('button', {type: 'button', class: 'btn', 'data-goto': 'cuenta', text: user ? 'Ver mi cuenta' : 'Ir a Cuenta'})
        ));
      }
    }

    /* ---------- Navegación entre pantallas ---------- */
    function go(name, data = {}) {
      screen = {name, data};
      render();
      if (view?.classList.contains('active')) {
        const heading = body.querySelector('h1');
        if (heading) { heading.tabIndex = -1; heading.focus({preventScroll: true}); }
        root.scrollIntoView?.({block: 'start', behavior: 'instant'});
      }
    }
    const link = (text, onclick, extra = {}) => el('button', {type: 'button', class: 'acc-link', onclick, text, ...extra});

    function render() {
      const builders = {loading, unavailable, signup, login, recovery, reset, 'check-email': checkEmail, 'reset-done': resetDone, dashboard, review: reviewScreen};
      body.replaceChildren((builders[screen.name] || loading)(screen.data));
    }

    /* Pantalla partida (referencia Figma 6:1929). */
    function split(...content) {
      return el('div', {class: 'acc-split acc-enter'},
        el('aside', {class: 'acc-art'},
          el('div', {class: 'acc-art-copy'},
            el('p', {class: 'acc-kicker', text: 'Mi Roadmap · Cuenta'}),
            el('p', {class: 'acc-art-title', text: 'Tu avance te acompaña a cualquier dispositivo.'}),
            el('ul', {class: 'acc-perks'},
              ['Lecciones, ejercicios y lecturas guardados en tu cuenta.', 'Correo confirmado y contraseña cifrada por el servidor.', 'Si dos dispositivos difieren, tú decides qué conservar.']
                .map(text => el('li', {}, icon('check'), el('span', {text}))))),
          el('img', {class: 'acc-art-img', src: 'assets/img/worlds/cima.svg', alt: '', width: '1200', height: '448'})),
        el('div', {class: 'acc-panel'}, el('div', {class: 'acc-panel-inner'}, ...content)));
    }
    /* Tarjeta centrada (referencia Figma 6:67). */
    function card({iconName, avatar, title, lead, wide = false}, ...content) {
      return el('div', {class: 'acc-stage acc-enter'},
        el('section', {class: 'acc-card' + (wide ? ' is-wide' : ''), 'aria-labelledby': 'accountTitle'},
          avatar ? el('span', {class: 'acc-avatar', 'aria-hidden': 'true', text: avatar}) : icon(iconName, 'acc-avatar'),
          el('h1', {id: 'accountTitle', text: title}),
          lead ? (typeof lead === 'string' ? el('p', {class: 'acc-lead', text: lead}) : lead) : null,
          ...content));
    }

    function loading() {
      return card({iconName: 'cloud', title: 'Tu cuenta', lead: 'Comprobando el servidor de la academia…'});
    }

    function unavailable({reason}) {
      const noServer = reason === 'server';
      const steps = noServer
        ? [['En la carpeta del proyecto, ejecuta ', code('npm install'), ' (solo la primera vez).'],
          ['Prepara la base de datos local con ', code('npm run db:local'), '.'],
          ['Inicia la academia con ', code('npm start'), ' y abre ', code('http://localhost:8787'), '.']]
        : [['Ejecuta ', code('npm run db:local'), ' para preparar la base de datos local.'],
          ['Reinicia el servidor con ', code('npm start'), '.']];
      return card({iconName: 'server', title: noServer ? 'Las cuentas necesitan el servidor' : 'Cuentas sin configurar',
        lead: noServer ? 'Esta página se abrió sin el servidor de la academia, así que no se pueden crear cuentas ni iniciar sesión.'
          : 'El servidor está activo, pero todavía no tiene una base de datos para las cuentas.'},
        el('ol', {class: 'acc-steps'}, steps.map(parts => el('li', {}, ...parts))),
        el('p', {class: 'acc-note'}, icon('check'), el('span', {text: 'Mientras tanto, tu avance sigue guardándose en este navegador. Puedes exportarlo desde Respaldos.'})),
        el('div', {class: 'acc-actions'}, el('button', {type: 'button', class: 'acc-submit', onclick: () => boot(), text: 'Volver a comprobar'})));
    }

    /* ---------- Formularios ---------- */
    function field(form, {name, label, type = 'text', autocomplete, hint = '', attrs = {}, reveal = false, after = null}) {
      const id = 'acc-' + form + '-' + name;
      const input = el('input', {id, name, type, autocomplete, 'aria-describedby': (hint ? id + '-hint ' : '') + id + '-error', ...attrs});
      const toggle = reveal ? el('button', {type: 'button', class: 'acc-reveal', 'aria-controls': id, 'aria-pressed': 'false', 'aria-label': 'Mostrar contraseña'},
        icon('eye'), el('span', {text: 'Mostrar'})) : null;
      toggle?.addEventListener('click', () => {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        toggle.setAttribute('aria-pressed', String(show));
        toggle.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
        toggle.replaceChildren(icon(show ? 'eyeOff' : 'eye'), el('span', {text: show ? 'Ocultar' : 'Mostrar'}));
      });
      if (reveal) input.dataset.secret = '1';
      return el('div', {class: 'acc-field', 'data-field': name},
        el('div', {class: 'acc-label-row'}, el('label', {for: id, text: label}), toggle),
        el('div', {class: 'acc-control'}, input),
        hint ? el('p', {class: 'acc-hint', id: id + '-hint', text: hint}) : null,
        el('p', {class: 'acc-error', id: id + '-error', hidden: true}),
        after);
    }

    function form(kind, {fields, submit, busy, validate, onSubmit, extra = null}) {
      const message = el('div', {class: 'acc-message', role: 'alert', hidden: true});
      const button = el('button', {type: 'submit', class: 'acc-submit'}, el('span', {text: submit}));
      const node = el('form', {class: 'acc-form', novalidate: true, 'data-kind': kind}, ...fields, extra, message, button);
      const values = () => Object.fromEntries(new FormData(node));
      const boxes = () => [...node.querySelectorAll('.acc-field')];
      function setError(box, text) {
        const input = box.querySelector('input'), error = box.querySelector('.acc-error');
        error.textContent = text;
        error.hidden = !text;
        box.classList.toggle('invalid', Boolean(text));
        if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
      }
      function showErrors(errors) {
        boxes().forEach(box => setError(box, errors[box.dataset.field] || ''));
        const first = node.querySelector('.acc-field.invalid');
        if (!first) return false;
        if (first.dataset.field === 'password' || first.dataset.field === 'confirm') {
          const control = first.querySelector('.acc-control');
          control.classList.remove('shake');
          void control.offsetWidth;
          control.classList.add('shake');
        }
        first.querySelector('input').focus();
        return true;
      }
      function showMessage(text, tone = 'error') {
        message.className = 'acc-message ' + tone;
        message.replaceChildren(icon(tone === 'error' ? 'alert' : 'check'), el('span', {text}));
        message.hidden = !text;
      }
      const clearSecrets = () => node.querySelectorAll('input[data-secret]').forEach(input => { input.value = ''; });
      node.addEventListener('input', event => {
        if (!node.dataset.submitted) return;
        const box = event.target.closest('.acc-field');
        if (box) setError(box, validate(values())[box.dataset.field] || '');
      });
      node.addEventListener('submit', async event => {
        event.preventDefault();
        if (node.getAttribute('aria-busy') === 'true') return;
        node.dataset.submitted = '1';
        showMessage('');
        const data = values();
        if (showErrors(validate(data))) return;
        node.setAttribute('aria-busy', 'true');
        button.disabled = true;
        button.replaceChildren(el('span', {class: 'acc-spinner', 'aria-hidden': 'true'}), el('span', {text: busy}));
        try {
          await onSubmit(data, {showMessage, showErrors});
        } catch (error) {
          const fields = error?.fields || {};
          if (Object.keys(fields).length && boxes().some(box => fields[box.dataset.field])) showErrors(fields);
          else showMessage(error?.message || MESSAGES.UNKNOWN);
        } finally {
          clearSecrets();
          if (node.isConnected) {
            node.removeAttribute('aria-busy');
            button.disabled = false;
            button.replaceChildren(el('span', {text: submit}));
          }
        }
      });
      if (screen.data?.message) showMessage(screen.data.message, screen.data.tone || 'error');
      return node;
    }

    const today = (() => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); })();

    function signup() {
      return split(
        el('h1', {id: 'accountTitle', text: 'Crea tu cuenta'}),
        el('p', {class: 'acc-switch'}, '¿Ya tienes una cuenta? ', link('Inicia sesión', () => go('login'))),
        form('signup', {
          submit: 'Crear cuenta', busy: 'Creando la cuenta…', validate: values => rules.validateSignup(values),
          fields: [
            field('signup', {name: 'username', label: 'Nombre de usuario', autocomplete: 'username', hint: 'Entre 3 y 24 caracteres: letras sin tilde, números, punto, guion o guion bajo.', attrs: {maxlength: 24, autocapitalize: 'off', spellcheck: 'false'}}),
            field('signup', {name: 'email', label: 'Correo electrónico', type: 'email', autocomplete: 'email', hint: 'Te enviaremos un enlace para confirmarlo.', attrs: {inputmode: 'email', autocapitalize: 'off', spellcheck: 'false', maxlength: 254}}),
            field('signup', {name: 'birthdate', label: 'Fecha de nacimiento', type: 'date', autocomplete: 'bday', hint: 'Debes tener 18 años o más. Solo se comprueba la edad: la fecha no se guarda.', attrs: {min: '1900-01-01', max: today}}),
            field('signup', {name: 'password', label: 'Contraseña', type: 'password', autocomplete: 'new-password', reveal: true, hint: 'Al menos ' + rules.MIN_PASSWORD + ' caracteres. Una frase larga es segura y fácil de recordar; puedes pegarla o usar tu gestor de contraseñas.', attrs: {maxlength: rules.MAX_PASSWORD * 2}})
          ],
          extra: el('p', {class: 'acc-legal', text: 'Al crear la cuenta confirmas que tienes 18 años o más. Solo se guardan tu usuario, tu correo y tu avance de estudio.'}),
          onSubmit: async data => {
            await api.signUp(data);
            go('check-email', {email: data.email.trim(), origin: 'signup'});
          }
        }),
        el('p', {class: 'acc-switch is-bottom'}, '¿Ya tienes una cuenta? ', link('Inicia sesión', () => go('login'))));
    }

    function login() {
      return split(
        el('h1', {id: 'accountTitle', text: 'Inicia sesión'}),
        el('p', {class: 'acc-switch'}, '¿Aún no tienes cuenta? ', link('Crea una', () => go('signup'))),
        form('login', {
          submit: 'Iniciar sesión', busy: 'Comprobando…', validate: values => rules.validateLogin(values),
          fields: [
            field('login', {name: 'identifier', label: 'Usuario o correo', autocomplete: 'username', attrs: {autocapitalize: 'off', spellcheck: 'false', maxlength: 254}}),
            field('login', {name: 'password', label: 'Contraseña', type: 'password', autocomplete: 'current-password', reveal: true, attrs: {maxlength: rules.MAX_PASSWORD * 2},
              after: el('div', {class: 'acc-forgot'}, link('¿Olvidaste tu contraseña?', () => go('recovery')))})
          ],
          onSubmit: async data => {
            try {
              await api.signIn(data);
            } catch (error) {
              if (error.code !== 'EMAIL_NOT_VERIFIED') throw error;
              go('check-email', {email: data.identifier.includes('@') ? data.identifier.trim() : '', origin: 'login'});
              return;
            }
            await afterSignIn('Sesión iniciada.');
          }
        }));
    }

    function recovery() {
      return split(
        el('h1', {id: 'accountTitle', text: 'Recupera tu contraseña'}),
        el('p', {class: 'acc-switch', text: 'Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.'}),
        form('recovery', {
          submit: 'Enviar enlace', busy: 'Enviando…', validate: values => rules.validateRecovery(values),
          fields: [field('recovery', {name: 'email', label: 'Correo electrónico', type: 'email', autocomplete: 'email', attrs: {inputmode: 'email', autocapitalize: 'off', spellcheck: 'false', maxlength: 254}})],
          onSubmit: async data => {
            await api.requestReset(data.email);
            go('check-email', {email: data.email.trim(), origin: 'recovery'});
          }
        }),
        el('p', {class: 'acc-switch is-bottom'}, link('← Volver a iniciar sesión', () => go('login'))));
    }

    function reset({token}) {
      return split(
        el('h1', {id: 'accountTitle', text: 'Elige una contraseña nueva'}),
        el('p', {class: 'acc-switch', text: 'Al guardarla se cerrarán las sesiones abiertas en otros dispositivos.'}),
        form('reset', {
          submit: 'Guardar contraseña', busy: 'Guardando…', validate: values => rules.validateReset(values),
          fields: [
            field('reset', {name: 'password', label: 'Contraseña nueva', type: 'password', autocomplete: 'new-password', reveal: true, hint: 'Al menos ' + rules.MIN_PASSWORD + ' caracteres.', attrs: {maxlength: rules.MAX_PASSWORD * 2}}),
            field('reset', {name: 'confirm', label: 'Repite la contraseña', type: 'password', autocomplete: 'new-password', reveal: true, attrs: {maxlength: rules.MAX_PASSWORD * 2}})
          ],
          onSubmit: async data => {
            try {
              await api.resetPassword(token, data.password);
            } catch (error) {
              if (error.code === 'INVALID_TOKEN' || error.code === 'TOKEN_EXPIRED') { go('recovery', {message: error.message}); return; }
              throw error;
            }
            go('reset-done');
          }
        }));
    }

    function checkEmail({email, origin}) {
      const leads = {
        signup: ['Si ', email, ' no tenía cuenta, te llegará un enlace para activarla. Si ya la tenía, el correo te explicará cómo entrar.'],
        login: ['Tu cuenta aún no está activada. Te enviamos un enlace nuevo', email ? ' a ' : ' al correo de tu cuenta', email || '', '.'],
        recovery: ['Si hay una cuenta con ', email, ', recibirás un enlace para elegir una contraseña nueva.']
      };
      const lead = el('p', {class: 'acc-lead'}, ...leads[origin].map((part, i) => part === email && part && i > 0 ? el('b', {text: part}) : part));
      const resend = origin !== 'recovery' && email ? el('button', {type: 'button', class: 'acc-secondary'}) : null;
      const resendStatus = el('p', {class: 'acc-hint acc-center', role: 'status'});
      function paintResend() {
        if (!resend) return;
        const wait = Math.ceil((resendAt - Date.now()) / 1000);
        resend.disabled = wait > 0;
        resend.textContent = wait > 0 ? 'Podrás reenviarlo en ' + wait + ' s' : 'Reenviar el enlace';
        if (wait > 0) setTimeout(() => resend.isConnected && paintResend(), 1000);
      }
      resend?.addEventListener('click', async () => {
        resendAt = Date.now() + 60000;
        paintResend();
        try {
          await api.resendVerification(email);
          resendStatus.textContent = 'Te enviamos un enlace nuevo.';
        } catch (error) {
          resendStatus.textContent = error.message;
        }
      });
      paintResend();
      return card({iconName: 'mail', title: 'Revisa tu correo', lead},
        el('p', {class: 'acc-hint acc-center', text: 'El enlace caduca en una hora y solo funciona una vez. Revisa también la carpeta de spam.'}),
        health?.mail === 'local' ? el('p', {class: 'acc-note'}, icon('server'),
          el('span', {}, 'Modo local: no se envían correos reales. Abre el archivo más reciente de la carpeta ', code('.local/outbox'), ' del proyecto y copia el enlace en este navegador.')) : null,
        el('div', {class: 'acc-actions'}, resend, el('button', {type: 'button', class: resend ? 'acc-link' : 'acc-submit', onclick: () => go('login'), text: 'Volver a iniciar sesión'})),
        resendStatus);
    }

    function resetDone() {
      return card({iconName: 'key', title: 'Contraseña actualizada', lead: 'Por seguridad cerramos las sesiones abiertas. Inicia sesión con tu contraseña nueva.'},
        el('div', {class: 'acc-actions'}, el('button', {type: 'button', class: 'acc-submit', onclick: () => go('login'), text: 'Iniciar sesión'})));
    }

    /* ---------- Cuenta abierta ---------- */
    const SUMMARY = [
      ['lessons', 'Lecciones con actividad'], ['verified', 'Ejercicios verificados'], ['readings', 'Lecturas registradas'],
      ['courses', 'Cursos registrados'], ['drafts', 'Borradores de código'], ['diagnostic', 'Respuestas del diagnóstico']
    ];
    const PROFILE = {completed: 'Completo', in_progress: 'En curso', skipped: 'Omitido', not_started: 'Sin empezar'};
    function summaryRows(summary) {
      return [
        ...SUMMARY.map(([key, label]) => [label, String(summary[key] || 0)]),
        ['Perfil académico', PROFILE[summary.profile] || '—'],
        ['Bitácora', summary.notes ? summary.notes + (summary.notes === 1 ? ' carácter' : ' caracteres') : 'Vacía'],
        ['Última actividad', summary.lastActivity ? dateFormat.format(Date.parse(summary.lastActivity)) : '—']
      ];
    }
    /* Con `other`, marca con texto y color las filas que difieren del otro lado. */
    function summaryList(summary, other = null) {
      if (!summary) return el('p', {class: 'acc-hint', text: 'Todavía no hay avance guardado.'});
      const theirs = other ? summaryRows(other) : null;
      return el('dl', {class: 'acc-summary'}, ...summaryRows(summary).map(([label, value], i) => {
        const differs = theirs && theirs[i][1] !== value;
        return el('div', {class: differs ? 'is-diff' : null}, el('dt', {text: label}),
          el('dd', {}, differs ? el('span', {class: 'acc-diff', text: 'Distinto'}) : null, value));
      }));
    }
    function refreshActivity() {
      api.activity().then(data => { activity = data.items; if (screen.name === 'dashboard') render(); }).catch(() => {});
    }
    const KIND = {primer_guardado: 'Primer guardado', sincronizacion: 'Sincronización', reemplazo: 'Avance reemplazado tras una revisión'};

    function dashboard() {
      const name = user.username || user.name || 'tu cuenta';
      const pill = el('div', {class: 'acc-sync', 'data-acc-sync': true});
      renderSyncPill(pill);
      const pending = sync.status === 'review' && review
        ? el('div', {class: 'acc-banner'}, icon('compare'), el('p', {text: 'Este navegador y tu cuenta tienen avances distintos.'}),
          el('button', {type: 'button', class: 'acc-secondary', onclick: () => go('review'), text: 'Revisar ahora'}))
        : null;
      const recent = el('ul', {class: 'acc-activity'});
      if (activity?.length) recent.append(...activity.slice(0, 5).map(item => el('li', {}, el('span', {text: KIND[item.kind] || item.kind}), el('time', {datetime: item.at, text: when(item.at)}))));
      else recent.append(el('li', {class: 'is-empty'}, el('span', {text: 'Aún no hay actividad registrada.'})));
      return card({avatar: name[0].toUpperCase(), title: 'Hola, ' + name, wide: true, lead: el('p', {class: 'acc-lead', text: user.email})},
        pill,
        pending,
        el('div', {class: 'acc-actions'}, el('button', {type: 'button', class: 'acc-submit', onclick: () => syncNow(true), text: 'Sincronizar ahora'})),
        el('div', {class: 'acc-columns'},
          el('section', {class: 'acc-block', 'aria-labelledby': 'accCloudHeading'}, el('h2', {id: 'accCloudHeading', text: 'Guardado en tu cuenta'}), summaryList(remoteSummary)),
          el('section', {class: 'acc-block', 'aria-labelledby': 'accActivityHeading'}, el('h2', {id: 'accActivityHeading', text: 'Actividad reciente'}), recent)),
        el('div', {class: 'acc-danger-zone'},
          el('p', {class: 'acc-hint', text: 'Al cerrar la sesión, tu avance sigue en este navegador y en tu cuenta.'}),
          el('button', {type: 'button', class: 'acc-secondary', onclick: signOut, text: 'Cerrar sesión'})));
    }

    function reviewScreen() {
      if (!review) return dashboard();
      const local = summarize(currentState());
      const backup = el('p', {class: 'acc-note'}, icon('alert'),
        el('span', {}, '¿Quieres guardar una copia de este navegador por si acaso? ',
          link('Exportar copia', () => exportBackup())));
      if (review.kind === 'upload') {
        return card({iconName: 'cloud', title: '¿Guardar tu avance en la cuenta?', wide: true,
          lead: 'Tu cuenta todavía está vacía y este navegador tiene avance. Revisa lo que se subirá antes de confirmar.'},
          el('section', {class: 'acc-block'}, el('h2', {text: 'Este navegador'}), summaryList(local)),
          el('div', {class: 'acc-actions'},
            el('button', {type: 'button', class: 'acc-submit', onclick: () => resolve('local'), text: 'Guardar en mi cuenta'}),
            el('button', {type: 'button', class: 'acc-link', onclick: postpone, text: 'Ahora no'})));
      }
      const sameTotals = review.remote.summary && summaryRows(local).every(([, value], i) => summaryRows(review.remote.summary)[i][1] === value);
      return card({iconName: 'compare', title: 'Elige qué avance conservar', wide: true,
        lead: 'Este navegador y tu cuenta tienen avances distintos. Compáralos: el que no elijas se reemplazará.'},
        el('div', {class: 'acc-columns'},
          el('section', {class: 'acc-block acc-choice-card'}, el('h2', {text: 'Este navegador'}), el('p', {class: 'acc-hint', text: 'En uso ahora'}), summaryList(local, review.remote.summary),
            el('button', {type: 'button', class: 'acc-choice', onclick: () => resolve('local'), text: 'Conservar este navegador'})),
          el('section', {class: 'acc-block acc-choice-card'}, el('h2', {text: 'Tu cuenta'}),
            el('p', {class: 'acc-hint', text: review.remote.updatedAt ? 'Guardado ' + when(review.remote.updatedAt) : ''}),
            summaryList(review.remote.summary, local),
            el('button', {type: 'button', class: 'acc-choice', onclick: () => resolve('remote'), text: 'Conservar mi cuenta'}))),
        sameTotals ? el('p', {class: 'acc-note'}, icon('alert'), el('span', {text: 'Los totales coinciden, pero el contenido no: por ejemplo, el texto de la bitácora, los borradores o las respuestas.'})) : null,
        backup,
        el('div', {class: 'acc-actions'}, el('button', {type: 'button', class: 'acc-link', onclick: postpone, text: 'Decidir más tarde'})));
    }

    /* ---------- Sesión ---------- */
    async function afterSignIn(message) {
      const session = await api.session();
      if (!session?.user) throw new Error('No se pudo abrir la sesión. Vuelve a intentarlo.');
      user = session.user;
      go('dashboard');
      if (message) toast(message);
      await reconcile();
    }
    async function signOut() {
      clearTimeout(timer);
      timer = null;
      if (sync.status === 'pending') await syncNow(false);
      try {
        await api.signOut();
      } catch (error) {
        toast(error.message, 5000);
        return;
      }
      user = null;
      review = null;
      remoteSummary = null;
      activity = null;
      setSync('signed-out');
      go('login');
      toast('Sesión cerrada. Tu avance sigue en este navegador.');
    }
    function signedOutByServer() {
      user = null;
      review = null;
      setSync('signed-out');
      if (screen.name === 'dashboard' || screen.name === 'review') go('login', {message: 'Tu sesión terminó. Inicia sesión de nuevo para seguir sincronizando.'});
    }

    /* ---------- Sincronización ---------- */
    async function remember(revision, state, at) {
      const hash = await fingerprint(state);
      writeLink(store, {userId: user.id, revision, hash, at: at || new Date().toISOString()});
      return hash;
    }
    async function push(baseRevision, state, reason) {
      setSync('saving');
      try {
        const saved = await api.putProgress(baseRevision, state, reason);
        await remember(saved.revision, state, saved.updatedAt);
        remoteSummary = saved.summary;
        review = null;
        setSync('synced', saved.updatedAt);
        refreshActivity();
        return true;
      } catch (error) {
        if (error.status === 409 && error.data?.revision) {
          review = {kind: 'conflict', remote: error.data};
          remoteSummary = error.data.summary;
          setSync('review');
          return false;
        }
        if (error.status === 401) signedOutByServer();
        else setSync('offline');
        return false;
      }
    }
    async function pull(remote, message) {
      const applied = await applyState(remote.state);
      if (!applied) {
        review = {kind: 'conflict', remote};
        setSync('review');
        return false;
      }
      await remember(remote.revision, currentState(), remote.updatedAt);
      remoteSummary = remote.summary;
      review = null;
      setSync('synced', remote.updatedAt);
      if (message) toast(message, 4000);
      return true;
    }
    async function reconcile() {
      if (!user) return;
      setSync('checking');
      let remote;
      try {
        remote = await api.getProgress();
      } catch (error) {
        if (error.status === 401) signedOutByServer(); else setSync('offline');
        return;
      }
      remoteSummary = remote.summary;
      const local = currentState();
      const [localHash, remoteHash] = await Promise.all([fingerprint(local), remote.state ? fingerprint(remote.state) : null]);
      const action = decide({
        link: readLink(store), userId: user.id, localHash, remoteHash, remoteRevision: remote.revision,
        localEmpty: isEmpty(summarize(local)), remoteEmpty: isEmpty(remote.summary)
      });
      if (action === 'synced') {
        await remember(remote.revision, local, remote.updatedAt);
        review = null;
        setSync('synced', remote.updatedAt);
      } else if (action === 'wait') {
        await remember(0, local, null);
        setSync('wait', null);
      } else if (action === 'push') {
        await push(remote.revision, local, 'sincronizacion');
      } else if (action === 'pull') {
        await pull(remote, 'Se cargó el avance más reciente de tu cuenta.');
      } else {
        review = {kind: action === 'upload-review' ? 'upload' : 'conflict', remote};
        setSync('review');
        // Con la cuenta abierta en pantalla, la revisión se muestra directamente.
        if (screen.name === 'dashboard') { go('review'); return; }
      }
      refreshActivity();
      if (screen.name === 'dashboard' || screen.name === 'review') render();
    }
    /* Un solo ciclo a la vez; si llegan cambios durante el envío, se repite al terminar. */
    async function syncNow(manual) {
      clearTimeout(timer);
      timer = null;
      if (!user) return;
      if (sync.status === 'review' && !manual) return;
      if (running) { again = true; return running; }
      running = (async () => {
        do {
          again = false;
          const linkNow = readLink(store);
          const local = currentState();
          if (!manual && linkNow?.userId === user.id && linkNow.revision > 0 && !isEmpty(summarize(local))) {
            const hash = await fingerprint(local);
            if (hash !== linkNow.hash) await push(linkNow.revision, local, 'sincronizacion');
            else setSync('synced', linkNow.at);
          } else {
            await reconcile();
          }
          manual = false;
        } while (again && sync.status !== 'review');
      })();
      try { await running; } finally { running = null; }
    }
    function notifySaved() {
      if (!user || sync.status === 'review' || sync.status === 'checking') return;
      setSync('pending');
      clearTimeout(timer);
      timer = setTimeout(() => syncNow(false), SYNC_DELAY);
    }
    async function resolve(choice) {
      if (!review) return;
      const remote = review.remote;
      if (choice === 'remote') {
        if (await pull(remote, 'Se conservó el avance de tu cuenta.')) go('dashboard');
        else go('review');
        return;
      }
      const ok = await push(remote.revision, currentState(), remote.revision === 0 ? 'sincronizacion' : 'reemplazo');
      if (ok) toast(remote.revision === 0 ? 'Tu avance se guardó en tu cuenta.' : 'Se conservó el avance de este navegador.', 4000);
      go(ok ? 'dashboard' : 'review');
    }
    function postpone() {
      go('dashboard');
      toast('La sincronización queda en pausa hasta que elijas.', 4000);
    }

    /* ---------- Arranque ---------- */
    async function boot() {
      const params = new URLSearchParams(location.search);
      const intent = params.get('cuenta');
      const token = params.get('token');
      const failed = params.get('error');
      if (intent) {
        // Los tokens de un solo uso no deben quedarse en la barra de direcciones ni en el historial.
        history.replaceState(null, '', location.pathname + location.hash);
        showView('cuenta');
      }
      go('loading');
      try {
        health = await api.health();
      } catch {
        health = null;
      }
      if (!health?.accounts) {
        setSync('off');
        go('unavailable', {reason: health ? 'accounts' : 'server'});
        return;
      }
      if (intent === 'restablecer' && token && !failed && /^[\w-]{8,200}$/.test(token)) {
        setSync('signed-out');
        go('reset', {token});
        return;
      }
      let session = null;
      try { session = await api.session(); } catch { session = null; }
      if (session?.user) {
        user = session.user;
        go('dashboard');
        if (intent === 'verificada') toast('Correo confirmado. Tu cuenta está activa.', 4000);
        await reconcile();
        return;
      }
      setSync('signed-out');
      if (intent === 'verificada' && failed) go('login', {message: 'El enlace de confirmación caducó o ya se usó. Inicia sesión y te enviaremos uno nuevo.'});
      else if (intent === 'restablecer') go('recovery', {message: MESSAGES.INVALID_TOKEN});
      else if (intent === 'entrar' || readLink(store)) go('login');
      else go('signup');
    }

    renderChrome();
    render();
    boot();
    return {notifySaved, syncNow, open: () => showView('cuenta')};
  }

  window.RoadmapApp = window.RoadmapApp || {};
  window.RoadmapApp.account = {mount};
})();
