(function () {
  'use strict';

  const browser = typeof window !== 'undefined';
  const storage = browser ? window.RoadmapApp.storage : require('./storage.js');
  const options = storage.constants;
  const levels = {
    scratch: ['Desde cero', 'Voy a escribir mis primeros programas.'],
    basic: ['Básico', 'Puedo seguir un ejemplo y hacer pequeños cambios.'],
    solid_basic: ['Básico sólido', 'Uso condiciones, ciclos y funciones en ejercicios conocidos.'],
    intermediate: ['Intermedio', 'Divido problemas nuevos en partes y pruebo mis soluciones.']
  };
  const languageNames = { python: 'Python', javascript: 'JavaScript', go: 'Go', rust: 'Rust' };
  const experiences = { not_sure: 'No estoy seguro', intro: 'Introducción', basic: 'Básico', intermediate: 'Intermedio' };
  const goalNames = {
    fundamentos: 'Afianzar los fundamentos', materias_universitarias: 'Preparar materias universitarias',
    ejercicios_sin_tutoriales: 'Resolver ejercicios sin tutoriales', proyecto_de_portafolio: 'Construir un proyecto de portafolio',
    explorar_especializaciones: 'Explorar especializaciones'
  };
  const hours = { '2-4h': '2–4 horas semanales', '5-7h': '5–7 horas semanales',
    '8-10h': '8–10 horas semanales', '10+h': 'Más de 10 horas semanales' };
  const topics = ['Nivel declarado', 'Lenguajes', 'Objetivos', 'Disponibilidad'];
  const titles = ['¿Cómo describes tu nivel actual?', '¿Qué lenguajes quieres practicar?',
    '¿Qué te gustaría conseguir?', '¿Cuánto tiempo quieres dedicar?'];
  const greetings = ['¡Hola! Empecemos por conocerte.', 'Ahora, tus lenguajes.', 'Hablemos de tus metas.', 'Último paso.'];
  const hints = ['Elige la descripción que más se parece a tu experiencia. Puedes decidirlo al final.',
    'Selecciona los que te interesan. Puedes dejar su experiencia o prioridad sin definir.',
    'Elige hasta dos objetivos. Puedes dejar la selección vacía y decidirlo después.',
    'Piensa en una semana habitual. Puedes ajustar estos tiempos cuando cambie tu rutina.'];

  function toggle(values, id, selected) {
    return selected ? Array.from(new Set([...values, id])) : values.filter(value => value !== id);
  }

  function resumeStep(profile) {
    if (!profile.declaredLevel) return 1;
    if (!profile.languages.length) return 2;
    if (!profile.goals.length) return 3;
    if (profile.weeklyAvailability === null && profile.sessionMinutes === null) return 4;
    return 5;
  }

  // El número de pantalla es local. Cada respuesta válida se aplica al estado vivo
  // antes de intentar guardarla, igual que las notas y las actividades del roadmap.
  function createWizard(getState, save) {
    let screen = 0;
    function update(fields) {
      const state = getState();
      const profile = { ...state.profile, status: 'in_progress', ...fields, updatedAt: new Date().toISOString() };
      storage.validateImportPayload({ ...state, profile });
      state.profile = profile;
      return save();
    }
    return {
      get screen() { return screen; },
      get profile() { return getState().profile; },
      close() { screen = 0; },
      open() {
        const profile = getState().profile;
        screen = profile.status === 'completed' ? 5 : resumeStep(profile);
        if (profile.status === 'not_started' || profile.status === 'skipped') update({ status: 'in_progress' });
      },
      go(step) {
        if (!Number.isInteger(step) || step < 1 || step > 5) return;
        screen = step;
      },
      skip() {
        screen = 0;
        return update({ status: 'skipped' });
      },
      finish() {
        if (screen !== 5 || !getState().profile.declaredLevel) throw new Error('Elige tu nivel declarado antes de finalizar.');
        return update({ status: 'completed' });
      },
      setExperience(id, experience) {
        const languages = getState().profile.languages;
        if (!languages.some(item => item.id === id)) throw new Error('Selecciona primero el lenguaje.');
        return update({ languages: languages.map(item => item.id === id ? { ...item, experience } : item) });
      },
      change(field, value, selected) {
        const p = getState().profile;
        switch (field) {
          case 'level': return update({ declaredLevel: value });
          case 'language': {
            const kept = p.languages.filter(item => item.id !== value);
            if (selected && !p.languages.some(item => item.id === value)) {
              return update({ languages: [...p.languages, { id: value, experience: 'not_sure' }] });
            }
            if (selected) return;
            return update({ languages: kept, priorityLanguages: p.priorityLanguages.filter(id => id !== value) });
          }
          case 'priority': return update({ priorityLanguages: toggle(p.priorityLanguages, value, selected) });
          case 'goal': {
            const goals = toggle(p.goals, value, selected);
            return update({ goals, goalsStatus: goals.length ? 'defined' : 'undecided' });
          }
          case 'hours': return update({ weeklyAvailability: value || null, availabilityStatus: value ? 'defined' : 'undecided' });
          case 'minutes': return update({ sessionMinutes: value === '' ? null : Number(value) });
          default: throw new Error('Opción de perfil desconocida.');
        }
      }
    };
  }

  function element(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }

  function icon(path) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', path);
    svg.append(line);
    return svg;
  }

  function button(action, label, primary = false) {
    const control = element('button', primary ? 'btn primary' : 'btn', label);
    control.type = 'button';
    control.dataset.profileAction = action;
    return control;
  }

  function group(label) {
    const fieldset = element('fieldset', 'profile-group');
    fieldset.append(element('legend', '', label));
    return fieldset;
  }

  function choice(field, value, label, checked, description, disabled = false) {
    const card = element('label', 'profile-choice');
    const control = element('input');
    control.type = field === 'level' ? 'radio' : 'checkbox';
    control.name = 'profile-' + field;
    control.id = 'profile-' + field + '-' + value;
    control.value = value;
    control.dataset.field = field;
    control.checked = checked;
    control.disabled = disabled;
    const copy = element('span');
    copy.append(element('strong', '', label));
    if (description) copy.append(element('small', '', description));
    card.htmlFor = control.id;
    card.append(copy, control);
    return card;
  }

  function select(field, label, choices, current, language) {
    const wrapper = element('label', 'profile-select');
    wrapper.append(element('span', '', label));
    const control = element('select');
    control.id = 'profile-' + field + (language ? '-' + language : '');
    wrapper.htmlFor = control.id;
    control.dataset.field = field;
    if (language) control.dataset.language = language;
    for (const [value, name] of choices) control.add(new Option(name, value ?? ''));
    control.value = current ?? '';
    wrapper.append(control);
    return wrapper;
  }

  function stepFields(step, p) {
    const content = document.createDocumentFragment();
    if (step === 1) {
      const fieldset = group('Nivel declarado');
      for (const id of options.DECLARED_LEVELS.filter(Boolean)) {
        fieldset.append(choice('level', id, levels[id][0], p.declaredLevel === id, levels[id][1]));
      }
      content.append(fieldset);
    } else if (step === 2) {
      const fieldset = group('Lenguajes de interés');
      for (const id of options.SUPPORTED_LANGUAGES) {
        const language = p.languages.find(item => item.id === id);
        const row = element('div', 'profile-language');
        row.append(choice('language', id, languageNames[id], Boolean(language)));
        if (language) row.append(select('experience', 'Experiencia en ' + languageNames[id],
          Object.entries(experiences), language.experience, id));
        fieldset.append(row);
      }
      content.append(fieldset);
      if (p.languages.length) {
        const priorities = group('¿Cuáles quieres priorizar? (hasta dos)');
        for (const { id } of p.languages) {
          const chosen = p.priorityLanguages.includes(id);
          priorities.append(choice('priority', id, languageNames[id], chosen, '', !chosen && p.priorityLanguages.length === 2));
        }
        content.append(priorities);
        if (p.priorityLanguages.length === 2) content.append(element('p', 'selection-help',
          'Ya elegiste dos prioridades. Quita una para elegir otra.'));
      }
    } else if (step === 3) {
      const fieldset = group('Objetivos de aprendizaje');
      for (const id of options.GOALS) {
        const chosen = p.goals.includes(id);
        fieldset.append(choice('goal', id, goalNames[id], chosen, '', !chosen && p.goals.length === 2));
      }
      content.append(fieldset);
    } else {
      const fieldset = group('Tiempo de estudio');
      fieldset.append(select('hours', 'Disponibilidad semanal', options.WEEKLY_AVAILABILITIES.map(id =>
        [id, hours[id] || 'Todavía no definida']), p.weeklyAvailability));
      fieldset.append(select('minutes', 'Duración habitual de una sesión', options.SESSION_MINUTES.map(n =>
        [n, n === null ? 'Sin definir' : n + ' minutos']), p.sessionMinutes));
      content.append(fieldset);
    }
    if (step === 3 && p.goals.length === 2) content.append(element('p', 'selection-help',
      'Ya elegiste dos objetivos. Quita uno para cambiar la selección.'));
    return content;
  }

  function summary(p) {
    const list = element('dl', 'profile-summary');
    const languages = p.languages.map(({ id, experience }) => languageNames[id] + ' · ' + experiences[experience]);
    if (!languages.length) languages.push('Sin lenguajes seleccionados');
    const priorities = p.priorityLanguages.map(id => languageNames[id]).join(', ') || 'Sin definir';
    const values = [
      p.declaredLevel ? levels[p.declaredLevel][0] : 'Pendiente de elegir',
      [...languages, 'Prioridades: ' + priorities].join('\n'),
      p.goals.map(id => goalNames[id]).join('\n') || 'Todavía sin definir',
      [hours[p.weeklyAvailability] || 'Semana sin definir', p.sessionMinutes ? p.sessionMinutes + ' minutos por sesión' : 'Sesión sin definir'].join('\n')
    ];
    topics.forEach((title, index) => {
      const row = element('div');
      const term = element('dt', '', title);
      const edit = button('edit', 'Editar');
      edit.dataset.step = String(index + 1);
      edit.setAttribute('aria-label', 'Editar ' + title.toLowerCase());
      const detail = element('dd', '', values[index]);
      detail.append(edit);
      row.append(term, detail);
      list.append(row);
    });
    return list;
  }

  function mount(panel, getState, save) {
    const wizard = createWizard(getState, save);
    let editingFromReview = false;
    const home = panel.closest('#view-perfil');
    const card = panel.closest('.profile-card');
    let previousStep = 0;
    let homeScroll = 0;
    function render(focus, error) {
      const p = wizard.profile;
      const step = wizard.screen;
      const returning = previousStep > 0 && step === 0;
      if (step && !previousStep) {
        homeScroll = window.scrollY;
        card.style.setProperty('--profile-preview-height', getComputedStyle(card).height);
      }
      home.classList.toggle('profile-open', step > 0);
      if (home.classList.contains('active')) {
        document.getElementById('crumbName').textContent = step ? 'Perfil académico' : 'Perfil';
      }
      const done = p.status === 'completed';
      const fragment = document.createDocumentFragment();
      const title = element(step ? 'h1' : 'h2');
      title.id = 'profileHeading';
      title.tabIndex = -1;
      const actions = element('div', 'profile-actions');
      if (step === 0) {
        title.textContent = 'Mi perfil académico';
        const open = { not_started: 'Configurar perfil', skipped: 'Configurar perfil',
          in_progress: 'Continuar perfil', completed: 'Consultar perfil' };
        actions.append(button('open', open[p.status]));
        if (p.status === 'not_started') actions.append(button('skip', 'Omitir por ahora'));
        fragment.append(title, summary(p), actions);
      } else {
        const editing = step <= 4;
        // Barra superior: volver, progreso, paso actual y salida para continuar más tarde.
        const top = element('div', 'onb-top');
        const back = button(done && !editing ? 'close' : 'back', '');
        back.className = 'icon-btn';
        back.setAttribute('aria-label', done && !editing ? 'Volver a mi perfil' : 'Paso anterior');
        back.append(icon('M15 5l-7 7 7 7'));
        const bar = element('div', 'onb-bar');
        bar.setAttribute('role', 'progressbar');
        bar.setAttribute('aria-label', 'Progreso del perfil académico');
        bar.setAttribute('aria-valuemin', '0');
        bar.setAttribute('aria-valuemax', '4');
        bar.setAttribute('aria-valuenow', String(editing ? step - 1 : 4));
        const fill = element('i');
        fill.style.width = (editing ? (step - 1) / 4 * 100 + 6 : 100) + '%';
        bar.append(fill);
        top.append(back, bar, element('span', 'onb-count', editing ? 'Paso ' + step + ' de 4' : done ? 'Completado' : 'Revisión'));
        if (!done) {
          const later = button('close', 'Continuar más tarde');
          later.className = 'onb-later';
          top.append(later);
        }
        fragment.append(top);
        title.textContent = editing ? titles[step - 1] : done ? 'Tu perfil académico' : 'Revisa tu perfil';
        const hint = editing ? hints[step - 1] : 'Estas respuestas describen cómo te ves y qué quieres estudiar. El diagnóstico de competencias será independiente.';
        // La guía formula la pregunta dentro de un globo de diálogo (SVG estático, sin datos del estudiante).
        const guide = element('div', 'onb-guide');
        const mascot = element('span', 'onb-mascot');
        mascot.setAttribute('aria-hidden', 'true');
        if (typeof guideMascot === 'function') mascot.innerHTML = guideMascot('happy');
        const bubble = element('div', 'onb-bubble');
        bubble.append(element('span', 'onb-greeting', editing ? greetings[step - 1] : done ? '¡Perfil listo!' : 'Casi terminamos'), title, element('p', 'profile-hint', hint));
        guide.append(mascot, bubble);
        fragment.append(guide);
        if (error) {
          const message = element('p', 'profile-error', error);
          message.id = 'profileError';
          title.setAttribute('aria-describedby', message.id);
          fragment.append(message);
        }
        fragment.append(editing ? stepFields(step, p) : summary(p));
        if (done && !editing) {
          actions.append(button('close', 'Volver a mi perfil'));
        } else {
          const nextLabel = step === 4 || editingFromReview ? 'Revisar perfil' : 'Continuar';
          const secondary = element('details', 'profile-options');
          secondary.append(element('summary', '', 'Más opciones'), button('back', 'Paso anterior'), button('skip', 'Omitir perfil'));
          actions.append(secondary, button(editing ? 'next' : 'finish', editing ? nextLabel + ' →' : 'Finalizar perfil', true));
        }
        fragment.append(actions);
        if (done && !editing) {
          for (const [label, view] of [['Explorar el mapa', 'roadmap'], ['Ir al diagnóstico', 'diagnostico']]) {
            const link = button('navigate', label);
            link.dataset.goto = view;
            actions.append(link);
          }
        }
      }
      panel.replaceChildren(fragment);
      if (step && (step !== previousStep || focus === 'profileHeading')) {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      if (step && step !== previousStep && panel.animate && !document.documentElement.hasAttribute('data-motion-off')) {
        panel.animate([{ transform: 'translateX(' + (step > previousStep ? 16 : -16) + 'px)' },
          { transform: 'translateX(0)' }], { duration: 180, easing: 'ease-out' });
      }
      previousStep = step;
      if (returning) {
        window.scrollTo({ top: homeScroll, behavior: 'instant' });
        if (focus) panel.querySelector('[data-profile-action="open"]').focus({ preventScroll: true });
        return;
      }
      if (focus) {
        const target = document.getElementById(focus) || title;
        target.focus({ preventScroll: true });
      }
    }

    panel.addEventListener('change', event => {
      const control = event.target;
      if (!control.dataset.field) return;
      try {
        if (control.dataset.field === 'experience') wizard.setExperience(control.dataset.language, control.value);
        else wizard.change(control.dataset.field, control.value, control.checked);
        render(control.id);
      } catch (error) {
        render(control.id, 'Revisa la selección. Elige una opción disponible dentro del límite indicado.');
      }
    });
    panel.addEventListener('click', event => {
      const control = event.target.closest('[data-profile-action]');
      if (!control) return;
      switch (control.dataset.profileAction) {
        case 'open': editingFromReview = false; wizard.open(); break;
        case 'skip': wizard.skip(); break;
        case 'close': wizard.close(); break;
        case 'back':
          if (wizard.screen === 1) wizard.close();
          else wizard.go(wizard.screen - 1);
          break;
        case 'next': wizard.go(editingFromReview ? 5 : wizard.screen + 1); editingFromReview = false; break;
        case 'edit': editingFromReview = true; wizard.go(Number(control.dataset.step)); break;
        case 'finish':
          if (!wizard.profile.declaredLevel) {
            editingFromReview = true;
            wizard.go(1);
            render('profileHeading', 'Para finalizar, elige el nivel que mejor describe tu experiencia.');
            return;
          }
          wizard.finish();
          break;
        default: return;
      }
      render('profileHeading');
    });
    return {
      open() { editingFromReview = false; wizard.open(); render('profileHeading'); },
      reset() { wizard.close(); render(); }
    };
  }

  const api = { createWizard, mount };
  if (browser) window.RoadmapApp.profile = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
