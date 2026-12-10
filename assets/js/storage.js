(function () {
  'use strict';

  const catalog = typeof module !== 'undefined' && module.exports ? require('./practice-catalog.js') : practiceCatalog;
  const constants = Object.freeze({
    STORAGE_KEY: 'miRoadmapProgramacionV1',
    SCHEMA_VERSION: 4,
    SUPPORTED_LANGUAGES: Object.freeze(['python', 'javascript', 'go', 'rust']),
    GOALS: Object.freeze(['fundamentos', 'materias_universitarias', 'ejercicios_sin_tutoriales',
      'proyecto_de_portafolio', 'explorar_especializaciones']),
    COMPETENCIES: Object.freeze(['variables_tipos', 'operadores_expresiones', 'condicionales', 'ciclos',
      'funciones', 'estructuras_datos', 'algoritmos_logica', 'depuracion_lectura']),
    DECLARED_LEVELS: Object.freeze([null, 'scratch', 'basic', 'solid_basic', 'intermediate']),
    WEEKLY_AVAILABILITIES: Object.freeze([null, '2-4h', '5-7h', '8-10h', '10+h']),
    SESSION_MINUTES: Object.freeze([null, 30, 45, 60, 75])
  });
  const { STORAGE_KEY: KEY, SCHEMA_VERSION, SUPPORTED_LANGUAGES, COMPETENCIES } = constants;
  const legacyFields = Object.freeze(['checks', 'quizPassed', 'quizScores', 'diagnosis', 'notes']);
  const forbiddenKeys = Object.freeze(['__proto__', 'constructor', 'prototype']);

  function createDefaultState() {
    return {
      schemaVersion: SCHEMA_VERSION, checks: {}, quizPassed: {}, quizScores: {}, diagnosis: {}, notes: '',
      lessons: {}, drafts: {}, externalPractice: {}, diagnosticAnswers: {},
      evidence: { verified: {}, readings: {}, courses: {} },
      profile: {
        status: 'not_started', updatedAt: null, declaredLevel: null, languages: [],
        priorityLanguages: [], goals: [], goalsStatus: 'undecided', weeklyAvailability: null,
        availabilityStatus: 'undecided', sessionMinutes: null
      },
      competencyAssessment: {
        bankVersion: 1, status: 'not_started', updatedAt: null, preferredCodeView: 'pseudo',
        answers: {}, skippedCompetencies: []
      }
    };
  }

  function requireValue(condition, field) {
    if (!condition) throw new Error('Valor o estructura no válidos en ' + field + '.');
  }

  function keysOf(record, field) {
    requireValue(record !== null && typeof record === 'object' &&
      [null, Object.prototype].includes(Object.getPrototypeOf(record)), field);
    const keys = Object.keys(record);
    requireValue(keys.every(key => !forbiddenKeys.includes(key)), field);
    return keys;
  }

  function exactFields(record, expected, field) {
    const keys = keysOf(record, field);
    requireValue(keys.length === expected.length && keys.every(key => expected.includes(key)), field);
  }

  function validateMap(record, field, validKey, validValue) {
    for (const key of keysOf(record, field)) {
      requireValue(validKey(key) && validValue(record[key]), field);
    }
  }

  function requireList(values, field) {
    requireValue(Array.isArray(values), field);
    const keys = Object.keys(values);
    requireValue(keys.length === values.length && keys.every((key, index) => key === String(index)), field);
  }

  function uniqueChoices(values, allowed, limit, field) {
    requireList(values, field);
    requireValue(values.length <= limit &&
      new Set(values).size === values.length && values.every(value => allowed.includes(value)), field);
  }

  function timestamp(value) {
    if (value === null) return true;
    if (typeof value !== 'string') return false;
    const match = /^(\d{4}-\d{2}-\d{2})(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?)?$/.exec(value);
    if (!match || !Number.isFinite(Date.parse(value))) return false;
    const day = new Date(match[1] + 'T00:00:00Z');
    return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === match[1];
  }

  // Identificadores posicionales publicados en v1, independientes del orden visual.
  const topicCounts = Object.freeze([5, 8, 8, 8, 7, 8, 7, 8]);
  function checkKey(key) {
    if (/^(?:w(?:[0-9]|1[01])|e(?:[0-9]|1\d|2[0-5])|p[0-7]_project)$/.test(key)) return true;
    const match = /^p([0-7])_([tc])([0-7])$/.exec(key);
    if (!match) return false;
    const phase = Number(match[1]);
    const criteriaCount = phase === 0 ? 3 : 4;
    return Number(match[3]) < (match[2] === 't' ? topicCounts[phase] : criteriaCount);
  }

  function validateProfile(profile) {
    exactFields(profile, Object.keys(createDefaultState().profile), 'profile');
    requireValue(['not_started', 'in_progress', 'completed', 'skipped'].includes(profile.status), 'profile.status');
    requireValue(timestamp(profile.updatedAt), 'profile.updatedAt');
    requireValue(constants.DECLARED_LEVELS.includes(profile.declaredLevel) &&
      (profile.status !== 'completed' || profile.declaredLevel !== null), 'declaredLevel');
    requireList(profile.languages, 'languages');
    const ids = profile.languages.map(language => {
      exactFields(language, ['id', 'experience'], 'languages');
      requireValue(['intro', 'basic', 'intermediate', 'not_sure'].includes(language.experience), 'experience');
      return language.id;
    });
    uniqueChoices(ids, SUPPORTED_LANGUAGES, SUPPORTED_LANGUAGES.length, 'languages');
    uniqueChoices(profile.priorityLanguages, ids, 2, 'priorityLanguages');
    uniqueChoices(profile.goals, constants.GOALS, 2, 'goals');
    requireValue(profile.goalsStatus === (profile.goals.length ? 'defined' : 'undecided'), 'goalsStatus');
    requireValue(constants.WEEKLY_AVAILABILITIES.includes(profile.weeklyAvailability), 'weeklyAvailability');
    requireValue(profile.availabilityStatus === (profile.weeklyAvailability === null ? 'undecided' : 'defined'), 'availabilityStatus');
    requireValue(constants.SESSION_MINUTES.includes(profile.sessionMinutes), 'sessionMinutes');
  }

  function validateAssessment(assessment) {
    exactFields(assessment, Object.keys(createDefaultState().competencyAssessment), 'competencyAssessment');
    requireValue(assessment.bankVersion === 1, 'bankVersion');
    requireValue(['not_started', 'in_progress', 'completed'].includes(assessment.status), 'competencyAssessment.status');
    requireValue(timestamp(assessment.updatedAt), 'competencyAssessment.updatedAt');
    requireValue(['pseudo', 'python', 'javascript'].includes(assessment.preferredCodeView), 'preferredCodeView');
    uniqueChoices(assessment.skippedCompetencies, COMPETENCIES, COMPETENCIES.length, 'skippedCompetencies');
    for (const id of keysOf(assessment.answers, 'answers')) {
      const answer = assessment.answers[id];
      requireValue(id.trim().length > 0, 'answers');
      exactFields(answer, ['selectedOptionId', 'isDontKnow', 'answeredAt'], 'answers');
      requireValue(typeof answer.isDontKnow === 'boolean' && timestamp(answer.answeredAt), 'answers');
      requireValue(answer.isDontKnow ? answer.selectedOptionId === null :
        typeof answer.selectedOptionId === 'string' && answer.selectedOptionId.trim().length > 0, 'selectedOptionId');
    }
  }

  function validateLearning(input) {
    for (const id of keysOf(input.lessons,'lessons')) {
      const topic = catalog.course.topics.find(t => t.id === id);
      const lesson = input.lessons[id];
      requireValue(topic,'lessons.id');
      exactFields(lesson,['lastActivity','visited','updatedAt','evidence','choice','prediction'],'lessons');
      uniqueChoices(lesson.visited,catalog.activities,catalog.activities.length,'lessons.visited');
      requireValue(lesson.visited.includes(lesson.lastActivity) && lesson.updatedAt !== null && timestamp(lesson.updatedAt),'lessons.lastActivity');
      uniqueChoices(lesson.evidence,['comprehension','prediction'],2,'lessons.evidence');
      requireValue(lesson.evidence.every(key => lesson.visited.includes(key)),'lessons.evidence');
      requireValue(lesson.choice === null || topic.options.includes(lesson.choice),'lessons.choice');
      requireValue(typeof lesson.prediction === 'string','lessons.prediction');
    }
    for (const id of keysOf(input.drafts,'drafts')) {
      const p = catalog.exercises.get(id);
      requireValue(p,'drafts.id');
      for (const lang of keysOf(input.drafts[id],'drafts.languages')) {
        requireValue(catalog.languagesFor(p).includes(lang),'drafts.language');
        const draft = input.drafts[id][lang];
        exactFields(draft,['code','manualCases'],'drafts');
        requireValue(typeof draft.code === 'string','drafts.code');
        for (const key of keysOf(draft.manualCases,'manualCases')) {
          const pair = p.cases.find(c => catalog.caseId(c) === key);
          const result = draft.manualCases[key];
          exactFields(result,['output','matches'],'manualCases');
          requireValue(pair && typeof result.output === 'string' && typeof result.matches === 'boolean','manualCases');
          requireValue(!result.matches || (catalog.matchesOutput(p,pair[1],result.output) && draft.code.trim() &&
            draft.code.trim() !== catalog.starterFor(p,lang).trim()),'manualCases.matches');
        }
      }
    }
    validateMap(input.externalPractice,'externalPractice',id => catalog.external.some(p => p.id === id),
      value => typeof value === 'string' && value !== 'new' && Object.hasOwn(catalog.statuses,value));
    for (const id of keysOf(input.diagnosticAnswers,'diagnosticAnswers')) {
      const q = catalog.course.diagnostic.find(item => item.id === id);
      requireValue(q && q.options.includes(input.diagnosticAnswers[id]),'diagnosticAnswers');
    }
  }

  // v4: evidencias que antes se perdían al recargar (ejercicios verificados, lecturas y cursos).
  function validateEvidence(evidence) {
    exactFields(evidence, ['verified', 'readings', 'courses'], 'evidence');
    for (const id of keysOf(evidence.verified, 'evidence.verified')) {
      const p = catalog.exercises.get(id);
      const record = evidence.verified[id];
      requireValue(p && !p.source && !p.command, 'evidence.verified.id');
      exactFields(record, ['language', 'code', 'verifiedAt'], 'evidence.verified');
      requireValue(catalog.languagesFor(p).includes(record.language), 'evidence.verified.language');
      requireValue(typeof record.code === 'string' && record.code.trim() && record.code.length <= 100000 &&
        record.code.trim() !== catalog.starterFor(p, record.language).trim(), 'evidence.verified.code');
      requireValue(record.verifiedAt !== null && timestamp(record.verifiedAt), 'evidence.verified.verifiedAt');
    }
    validateMap(evidence.readings, 'evidence.readings', id => catalog.course.topics.some(t => t.id === id),
      value => value !== null && timestamp(value));
    const courses = keysOf(evidence.courses, 'evidence.courses');
    requireValue(courses.length <= 500, 'evidence.courses');
    validateMap(evidence.courses, 'evidence.courses', url => url.length <= 400 && /^https:\/\/[^\s<>"]+$/.test(url),
      value => value !== null && timestamp(value));
  }

  function validateImportPayload(input) {
    const keys = keysOf(input, 'respaldo');
    const versioned = keys.includes('schemaVersion');
    const version = versioned ? input.schemaVersion : 1;
    if (![1, 2, 3, SCHEMA_VERSION].includes(version)) {
      const error = new Error('La versión de este respaldo es incompatible.');
      error.reason = 'version';
      throw error;
    }
    const fields = versioned ? [...legacyFields, 'schemaVersion'] : legacyFields;
    if (version >= 2) fields.push('profile','competencyAssessment');
    if (version >= 3) fields.push('lessons','drafts','externalPractice','diagnosticAnswers');
    if (version >= 4) fields.push('evidence');
    exactFields(input, fields, 'respaldo');
    const bool = value => typeof value === 'boolean';
    const phaseId = key => /^[0-7]$/.test(key);
    validateMap(input.checks, 'checks', checkKey, bool);
    validateMap(input.quizPassed, 'quizPassed', phaseId, bool);
    validateMap(input.quizScores, 'quizScores', phaseId, score => Number.isInteger(score) && score >= 0 && score <= 3);
    const attempted = Object.keys(input.quizScores);
    requireValue(attempted.length === Object.keys(input.quizPassed).length, 'quizPassed / quizScores');
    for (const id of attempted) {
      requireValue(Object.prototype.hasOwnProperty.call(input.quizPassed, id) &&
        input.quizPassed[id] === (input.quizScores[id] >= 2), 'quizPassed / quizScores');
    }
    validateMap(input.diagnosis, 'diagnosis', key => /^(?:\d|1[01])$/.test(key), value => ['', 'si', 'medio', 'no'].includes(value));
    requireValue(typeof input.notes === 'string', 'notes');
    if (version >= 2) {
      validateProfile(input.profile);
      validateAssessment(input.competencyAssessment);
    }
    if (version >= 3) validateLearning(input);
    if (version >= 4) validateEvidence(input.evidence);
    return true;
  }

  function copyJson(value) {
    if (Array.isArray(value)) return value.map(copyJson);
    if (value === null || typeof value !== 'object') return value;
    return Object.fromEntries(Object.keys(value).map(key => [key, copyJson(value[key])]));
  }

  function migrateState(input) {
    validateImportPayload(input);
    const copy = copyJson(input);
    return Object.assign(createDefaultState(), copy, { schemaVersion: SCHEMA_VERSION });
  }

  function exportState(state) {
    return JSON.stringify(migrateState(state), null, 2);
  }

  /* Resumen comparable de dos copias del avance (este navegador y la cuenta). */
  function summarizeState(input) {
    const state = migrateState(input);
    const dates = [state.profile.updatedAt, state.competencyAssessment.updatedAt,
      ...Object.values(state.lessons).map(l => l.updatedAt),
      ...Object.values(state.evidence.verified).map(v => v.verifiedAt),
      ...Object.values(state.evidence.readings), ...Object.values(state.evidence.courses)].filter(Boolean).sort();
    return {
      lessons: Object.keys(state.lessons).length,
      verified: Object.keys(state.evidence.verified).length,
      readings: Object.keys(state.evidence.readings).length,
      courses: Object.keys(state.evidence.courses).length,
      drafts: Object.keys(state.drafts).length,
      diagnostic: Object.keys(state.competencyAssessment.answers).length + Object.keys(state.diagnosticAnswers).length,
      profile: state.profile.status,
      notes: state.notes.length,
      lastActivity: dates.at(-1) || null
    };
  }

  // El bloqueo pertenece a la sesión y nunca forma parte del respaldo.
  function createStorage(storage) {
    const backend = () => storage === undefined ? window.localStorage : storage;
    let blocked = true;
    let lastRead;

    function loadState() {
      let reason = 'read';
      try {
        lastRead = backend().getItem(KEY);
        reason = 'invalid';
        const state = lastRead === null ? createDefaultState() : migrateState(JSON.parse(lastRead));
        blocked = false;
        return { ok: true, state, persistenceBlocked: false };
      } catch (error) {
        blocked = true;
        return { ok: false, reason: error.reason || reason, error, state: createDefaultState(), persistenceBlocked: true };
      }
    }

    function write(raw) {
      try {
        backend().setItem(KEY, raw);
        lastRead = raw;
        blocked = false;
        return { ok: true };
      } catch (error) {
        return { ok: false, reason: 'write', error };
      }
    }

    function saveState(state) {
      if (blocked) return { ok: false, reason: 'blocked', error: new Error('Guardado automático protegido.') };
      let raw;
      try {
        validateImportPayload(state);
        requireValue(state.schemaVersion === SCHEMA_VERSION, 'schemaVersion');
        raw = JSON.stringify(state);
      } catch (error) {
        return { ok: false, reason: 'invalid', error };
      }
      // Otra pestaña puede haber importado, reiniciado o guardado desde nuestra lectura.
      try {
        if (backend().getItem(KEY) !== lastRead) {
          blocked = true;
          return { ok: false, reason: 'changed', error: new Error('El avance guardado cambió en otra sesión.') };
        }
      } catch (error) {
        return { ok: false, reason: 'read', error };
      }
      return write(raw);
    }

    // La decisión se refiere al texto exacto revisado. La API de Web Storage
    // carece de una operación atómica de comparación y escritura entre pestañas.
    async function replaceAfterReview(confirmReplacement, commit) {
      try {
        const raw = backend().getItem(KEY);
        let protection = null;
        if (raw !== null) {
          try {
            validateImportPayload(JSON.parse(raw));
          } catch (error) {
            protection = error.reason || 'invalid';
          }
        }
        const review = {
          hasStored: raw !== null,
          changed: lastRead !== undefined && raw !== lastRead,
          protected: blocked,
          protection
        };
        if (typeof confirmReplacement !== 'function' || (await confirmReplacement(review)) !== true) {
          return { ok: false, reason: 'cancelled' };
        }
        if (backend().getItem(KEY) !== raw) return { ok: false, reason: 'changed' };
        return commit();
      } catch (error) {
        return { ok: false, reason: 'read', error };
      }
    }

    async function importState(text, confirmReplacement) {
      let candidate;
      let raw;
      try {
        candidate = migrateState(JSON.parse(text.replace(/^\uFEFF/, '')));
        raw = JSON.stringify(candidate);
      } catch (error) {
        return { ok: false, reason: error.reason || 'invalid', error };
      }
      return replaceAfterReview(confirmReplacement, () => {
        const result = write(raw);
        return result.ok ? { ok: true, state: candidate } : result;
      });
    }

    function resetState(confirmReplacement) {
      return replaceAfterReview(confirmReplacement, () => {
        try {
          backend().removeItem(KEY);
          lastRead = null;
          blocked = false;
          return { ok: true, state: createDefaultState() };
        } catch (error) {
          return { ok: false, reason: 'remove', error };
        }
      });
    }

    return { loadState, saveState, importState, resetState };
  }

  const api = Object.freeze({ constants, createDefaultState, validateImportPayload, migrateState, exportState, summarizeState, createStorage });
  if (typeof window !== 'undefined') {
    window.RoadmapApp = window.RoadmapApp || {};
    window.RoadmapApp.storage = api;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
