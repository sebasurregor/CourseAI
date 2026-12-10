/*
 * Pruebas unitarias del servicio de IA (server/ai/): perfiles, cola y saturación, caché, cancelación
 * de la petición anterior, lector incremental de la revisión y coherencia con las pruebas automáticas.
 * No usan Ollama ni la red.
 */
import assert from 'node:assert/strict';
import {describe, test} from 'node:test';
import {PROFILES, pickProfile} from '../server/ai/profiles.mjs';
import {completedFields, createFieldReader, finalizeReview, guardField, objectiveResults, reviewLinks} from '../server/ai/review.mjs';
import {guardHint, newCode} from '../server/ai/guard.mjs';
import {buildChat, exerciseContext} from '../server/ai/context.mjs';
import {verifyExercise} from '../server/verify.mjs';
import {createRequire} from 'node:module';
import {createCache, createScheduler, createSlots} from '../server/ai/scheduler.mjs';

const catalog = createRequire(import.meta.url)('../assets/js/practice-catalog.js');

test('el Tutor y el Reviewer usan la actividad de Python y la ruta curricular de 05C.1', () => {
  const exercise = exerciseContext('buscar-codigo-ordenado');
  const chat = buildChat({mode:'pista',message:'¿Cómo reduzco el intervalo?',lessonId:exercise.topic,exerciseId:exercise.id},PROFILES.fast,null);
  const context = chat.messages[0].content;
  assert.match(context,/Búsqueda lineal y binaria/);
  assert.match(context,/Localizar una baliza/);
  assert.doesNotMatch(context,/Orden de reparación|La versión que quedó en el historial|def buscar\(datos, objetivo\)/);
  const failed = reviewLinks(exercise,null,{passed:0,total:6});
  assert.equal(failed.siguiente.id, 'busqueda');
  assert.equal(failed.referencias.length, 2);
  assert.equal(reviewLinks(exercise,null,{passed:6,total:6}).siguiente.id, 'ordenamiento');
  assert.equal(reviewLinks(exerciseContext('rotar'),null,{passed:3,total:3}).siguiente.id, 'sin-repetidos');
  assert.equal(reviewLinks(exerciseContext('pila-deshacer'),null,{passed:3,total:3}).siguiente.id, 'cadenas');
});

test('Ciudad enlaza el reto y las lecturas del Reviewer sin exigir biblioteca privada', () => {
  const exercise = exerciseContext('capacidad-estante');
  const links = reviewLinks(exercise, null, {passed:0,total:4});
  assert.equal(links.siguiente.id, 'propiedad-validada');
  assert.equal(links.referencias.length, 2);
  const chat = buildChat({mode:'recordar', lessonId:exercise.topic, message:'¿Por qué validar primero?'}, PROFILES.fast, null);
  assert.equal(chat.citations.length, 0);
  assert.match(chat.messages[0].content, /Encapsulamiento y propiedades/);
});

test('Cima lleva de la guía al gestor y el Tutor contextualiza el hito sin revelar su solución', () => {
  const guide = exerciseContext('guia-entrega');
  assert.equal(reviewLinks(guide, null, {passed:4,total:4}).siguiente.id, 'gestor-cima');
  const project = exerciseContext('gestor-cima');
  assert.equal(reviewLinks(project, null, {passed:2,total:8}).siguiente.id, 'entrega-reproducible');
  const chat = buildChat({mode:'pista', lessonId:project.topic, exerciseId:project.id,
    message:'¿Cómo compruebo una carga rechazada?'}, PROFILES.fast, null);
  assert.match(chat.messages[0].content, /CARGA reemplaza la lista/);
  assert.doesNotMatch(chat.messages[0].content, /def leer\(ruta\)/);
});

test('el Reviewer recomienda práctica local para Go y Rust y deja corrección sin evaluar', () => {
  for (const id of ['go-proyecto-reto','rust-proyecto-reto']) {
    const exercise = exerciseContext(id);
    assert.equal(reviewLinks(exercise,null,null).siguiente.titulo, 'Comparar las salidas locales');
    const review = finalizeReview({text:'{}'},null,'',null,exercise.localPractice);
    const criterion = review.criterios.find(item=>item.id==='correccion');
    assert.equal(criterion.nivel,'no_evaluable');
    assert.match(criterion.explicacion,/práctica local/);
  }
});

const deferred = () => {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return {promise, resolve};
};

describe('perfiles', () => {
  test('eligen por tarea y comparten la ventana de contexto', () => {
    assert.equal(pickProfile({task: 'chat', mode: 'pista'}), PROFILES.fast);
    assert.equal(pickProfile({task: 'chat', mode: 'explicar'}), PROFILES.balanced);
    assert.equal(pickProfile({task: 'review', code: 'x = 1'}), PROFILES.balanced);
    assert.equal(pickProfile({task: 'review', code: 'x = 1\n'.repeat(80)}), PROFILES.deep);
    assert.equal(pickProfile({task: 'chat', mode: 'pista', requested: 'deep'}), PROFILES.deep);
    assert.equal(pickProfile({task: 'chat', mode: 'pista', requested: '__proto__'}), PROFILES.fast);
  });
});

describe('cola y límites', () => {
  test('respeta la concurrencia, informa la posición y responde 503 con la cola llena', async () => {
    const scheduler = createScheduler({concurrency: 1, maxQueue: 1});
    const gate = deferred();
    const first = scheduler.run(() => gate.promise);
    const positions = [];
    const second = scheduler.run(() => 'segunda', {onQueue: position => positions.push(position)});
    await assert.rejects(scheduler.run(() => 'tercera'), error => error.status === 503 && error.retryAfter > 0);
    assert.equal(scheduler.full(), true);
    gate.resolve('primera');
    assert.equal(await first, 'primera');
    assert.equal(await second, 'segunda');
    assert.deepEqual(positions, [1]);
    assert.deepEqual(scheduler.stats(), {active: 0, queued: 0, concurrency: 1, maxQueue: 1});
  });

  test('una petición cancelada sale de la cola sin ejecutarse', async () => {
    const scheduler = createScheduler({concurrency: 1, maxQueue: 4});
    const gate = deferred();
    const first = scheduler.run(() => gate.promise);
    const controller = new AbortController();
    let ran = false;
    const waiting = scheduler.run(() => { ran = true; }, {signal: controller.signal});
    controller.abort();
    await assert.rejects(waiting, {name: 'AbortError'});
    gate.resolve();
    await first;
    assert.equal(ran, false);
  });

  test('una nueva petición de la misma persona cancela la anterior', () => {
    const slots = createSlots();
    const old = new AbortController();
    const fresh = new AbortController();
    const releaseOld = slots.claim('review:u1', old);
    slots.claim('review:u1', fresh);
    slots.claim('review:u2', new AbortController());
    assert.equal(old.signal.aborted, true);
    assert.equal(fresh.signal.aborted, false);
    releaseOld();
    assert.equal(slots.size(), 2);
  });

  test('la caché descarta lo más antiguo y lo caducado', () => {
    const cache = createCache({max: 2, ttlMs: 1000});
    cache.set('a', 1);
    cache.set('b', 2);
    cache.get('a');
    cache.set('c', 3);
    assert.equal(cache.get('b'), undefined);
    assert.equal(cache.get('a'), 1);
    const old = createCache({ttlMs: -1});
    old.set('x', 1);
    assert.equal(old.get('x'), undefined);
  });
});

describe('revisión', () => {
  const failing = {passed: 1, total: 3, detail: ''};
  const passing = {passed: 3, total: 3, detail: ''};

  test('solo acepta resultados de pruebas coherentes', () => {
    assert.equal(objectiveResults({passed: 4, total: 3}), null);
    assert.equal(objectiveResults({passed: -1, total: 3}), null);
    assert.equal(objectiveResults('3/3'), null);
    assert.deepEqual(objectiveResults({passed: '2', total: 3, detail: 5}), {passed: 2, total: 3, origen: 'navegador', detail: ''});
  });

  test('el navegador no puede declarar su resultado como verificado y el detalle se centra en el caso que falla', () => {
    const detail = '✓ Caso 1 · Correcto\n' + 'x\n'.repeat(900) + '\n✗ Caso 2 · Revisa la salida\nEntrada:\n24\nSalida esperada:\nestable\nTu salida:\ncalor\n';
    const result = objectiveResults({passed: 1, total: 4, detail, origen: 'servidor'});
    assert.equal(result.origen, 'navegador');
    assert.match(result.detail, /^✗ Caso 2 · Revisa la salida\nEntrada:\n24/);
    assert.equal(objectiveResults({passed: 4, total: 4}, 'servidor').origen, 'servidor');
  });

  test('el lector entrega cada campo cuando su JSON está completo', () => {
    assert.deepEqual(completedFields('{"resumen": "a \\"b\\"", "bien": ["x"'), {resumen: 'a "b"'});
    const seen = [];
    const read = createFieldReader(failing, (name, value) => seen.push([name, value]));
    const text = JSON.stringify({resumen: 'Falta un caso.', bien: ['Lee bien la entrada'], mejorar: ['L2: revisa la condición'], siguiente_paso: 'Prueba 24.', pregunta: '¿Qué pasa en el límite?', criterios: {}});
    for (const piece of text.match(/.{1,5}/gs)) read(piece);
    assert.deepEqual(seen.map(([name]) => name), ['resumen', 'bien', 'mejorar', 'siguiente_paso', 'pregunta']);
  });

  test('descarta afirmaciones que contradicen las pruebas', () => {
    assert.equal(guardField('resumen', 'Tu código es correcto y funciona bien.', failing), 'Tu código supera 1 de 3 casos: hay al menos uno por corregir.');
    assert.equal(guardField('resumen', 'No es correcto todavía: falta el caso 24.', failing), 'No es correcto todavía: falta el caso 24.');
    assert.equal(guardField('resumen', 'Tiene un error en la lógica.', passing), 'Tu código supera los 3 casos de prueba.');
    assert.deepEqual(guardField('mejorar', ['El código falla con negativos', 'L4: un solo bucle bastaría'], passing), ['L4: un solo bucle bastaría']);
    assert.deepEqual(guardField('bien', ['Funciona correctamente', 'Nombres claros'], failing), ['Nombres claros']);
  });

  test('sin respuesta completa y válida no hay calificación', () => {
    assert.throws(() => finalizeReview({text: '{"resumen": "a"', doneReason: 'length'}, failing), /incompleta/);
    assert.throws(() => finalizeReview({text: '{"resumen": ', doneReason: 'stop'}, failing), /legible/);
  });

  const clima = 't = int(input())\nif t < 12:\n    print("frio")\nelif t < 24:\n    print("estable")\nelse:\n    print("calor")';

  test('la corrección la deciden las pruebas y cada criterio exige evidencia', () => {
    const text = JSON.stringify({
      resumen: 'Bien encaminado.', bien: [], mejorar: ['L2: revisa el límite'], siguiente_paso: 'Prueba 24.', pregunta: '¿Y con 24?',
      criterios: {
        requisitos: {nivel: 'cumple', linea: 1, fragmento: 't = int(input())', explicacion: 'Lee la temperatura como entero, como pide el enunciado.'},
        legibilidad: {nivel: 'cumple', linea: 0, fragmento: '', explicacion: ''},
        eficiencia: {nivel: 'perfecto', linea: 1, fragmento: 'x', explicacion: 'x'}
      }
    });
    const review = finalizeReview({text, doneReason: 'stop'}, failing, clima);
    const byId = Object.fromEntries(review.criterios.map(item => [item.id, item]));
    assert.deepEqual(Object.keys(byId), ['correccion', 'requisitos', 'legibilidad', 'eficiencia', 'buenas_practicas']);
    assert.equal(byId.correccion.nivel, 'mejorable');
    assert.equal(byId.correccion.fuente, 'pruebas');
    assert.equal(byId.requisitos.nivel, 'cumple');
    assert.equal(byId.legibilidad.nivel, 'no_evaluable');
    assert.equal(byId.eficiencia.nivel, 'no_evaluable');
    assert.equal(byId.buenas_practicas.nivel, 'no_evaluable');
    assert.deepEqual([byId.requisitos.linea, byId.requisitos.fragmento], [1, 't = int(input())']);
    const untested = finalizeReview({text, doneReason: 'stop'}, null, clima);
    assert.equal(untested.criterios[0].nivel, 'no_evaluable');
  });

  test('rechaza evidencia genérica, inventada, repetida o que escribe la corrección', () => {
    const loop = 'const n = Number(prompt());\nfor (let i = n; i > 1; i--) {\n  console.log(i);\n}\nconsole.log("¡Despegue!");';
    const review = criterios => finalizeReview({text: JSON.stringify({resumen: 'r', bien: [], mejorar: [], siguiente_paso: '', pregunta: '', criterios}), doneReason: 'stop'}, failing, loop);
    const byId = criterios => Object.fromEntries(review(criterios).criterios.map(item => [item.id, item]));
    const result = byId({
      // Línea mal contada: se corrige con la línea donde está el fragmento.
      requisitos: {nivel: 'mejorable', linea: 5, fragmento: 'i > 1', explicacion: 'La cuenta no imprime el 1 que pide el enunciado.'},
      // Observación general: no trata de legibilidad.
      legibilidad: {nivel: 'cumple', linea: 1, fragmento: 'Number(prompt())', explicacion: 'Lee correctamente el entero n.'},
      // Escribe la condición exacta que lo arregla.
      eficiencia: {nivel: 'mejorable', linea: 2, fragmento: 'for (let i = n; i > 1; i--)', explicacion: 'El bucle debe seguir mientras i >= 1 para dar todas las vueltas.'},
      // El fragmento no existe en el código.
      buenas_practicas: {nivel: 'cumple', linea: 3, fragmento: 'console.info(i)', explicacion: 'Usa const para declarar el valor leído.'}
    });
    assert.deepEqual([result.requisitos.nivel, result.requisitos.linea], ['mejorable', 2]);
    assert.equal(result.legibilidad.nivel, 'no_evaluable');
    assert.equal(result.eficiencia.nivel, 'no_evaluable');
    assert.equal(result.buenas_practicas.nivel, 'no_evaluable');
    assert.equal(result.buenas_practicas.fragmento, '');
    // La misma explicación en dos criterios solo cuenta una vez.
    const same = 'La variable n tiene un nombre corto pero claro en este contexto.';
    const twice = byId({legibilidad: {nivel: 'cumple', linea: 1, fragmento: 'const n', explicacion: same}, buenas_practicas: {nivel: 'cumple', linea: 1, fragmento: 'const n', explicacion: same}});
    assert.deepEqual([twice.legibilidad.nivel, twice.buenas_practicas.nivel], ['cumple', 'no_evaluable']);
    // Sin bucles ni consultas no se inventa la eficiencia.
    const plain = finalizeReview({text: JSON.stringify({criterios: {eficiencia: {nivel: 'cumple', linea: 1, fragmento: 't = int(input())', explicacion: 'Hace pocas operaciones y ningún cálculo innecesario.'}}}), doneReason: 'stop'}, failing, clima);
    assert.equal(plain.criterios.find(item => item.id === 'eficiencia').nivel, 'no_evaluable');
  });

  test('los textos no escriben la corrección exacta: señalan la zona', () => {
    const loop = 'const n = Number(prompt());\nfor (let i = n; i > 1; i--) {\n  console.log(i);\n}';
    assert.deepEqual(guardField('mejorar', ['L2: El bucle debe seguir mientras i >= 1.'], failing, loop), ['L2: compara lo que produce esta parte con la salida esperada del caso que falla.']);
    assert.deepEqual(guardField('mejorar', ['L2: la condición i > 1 deja fuera el último número.', 'Usa i >= 1.'], failing, loop), ['L2: la condición i > 1 deja fuera el último número.']);
    assert.equal(guardField('siguiente_paso', 'Cambia la L2 por for (let i = n; i >= 1; i--).', failing, loop), 'Revisa la línea L2 y comprueba a mano qué valores toma en el caso que falla.');
    assert.equal(guardField('pregunta', '¿Y si escribes i >= 1?', failing, loop), '');
    assert.equal(guardField('resumen', 'Bastaría con range(1, n + 1).', failing, loop), 'Tu código supera 1 de 3 casos: hay al menos uno por corregir.');
  });
});

describe('guardas de código nuevo', () => {
  const loop = 'const n = Number(prompt());\nfor (let i = n; i > 1; i--) {\n  console.log(i);\n}';

  test('distingue la cita del propio código de la corrección', () => {
    assert.deepEqual(newCode('L2: la condición i > 1 deja fuera el 1.', loop), []);
    assert.deepEqual(newCode('L2: debe seguir mientras i >= 1.', loop), ['i >= 1']);
    assert.ok(newCode('Inicializa total = 0 y recorre con range(1, n + 1).', loop).length >= 2);
    assert.deepEqual(newCode('Usa input(), elif y GROUP BY; cuenta con COUNT(*).', loop), []);
    assert.deepEqual(newCode('Resumen - compara la entrada/salida del caso 1: 3 / 2 / 1.', loop), []);
    assert.deepEqual(newCode('```js\nfor (let i = n; i >= 1; i--) {}\n```', loop), ['for (let i = n; i >= 1; i--) {}']);
  });

  test('un return con su valor es la corrección aunque el valor ya esté en el código', () => {
    // Regresión del benchmark consolidado: «L2: return base * altura;» llegó a «mejorar».
    const area = 'function area(base, altura) {\n  console.log(base * altura);\n}';
    assert.deepEqual(newCode('L2: return base * altura;', area), ['return base * altura']);
    assert.deepEqual(newCode('Devuélvelo con return base.', area), ['return base']);
    assert.deepEqual(newCode('Usa return para devolver el valor en lugar de console.log.', area), []);
    assert.deepEqual(newCode('Te falta usar return para.', area), []);
    const failing = objectiveResults({passed: 0, total: 3, detail: '✗ Caso 1'});
    // Regresión de la interfaz: «Añadir GROUP BY genero» dictaba la cláusula que faltaba.
    const sql = 'SELECT genero, COUNT(*) AS libros\nFROM libros\nORDER BY genero;';
    assert.deepEqual(newCode('Añadir GROUP BY genero a la consulta SQL.', sql), ['GROUP BY genero']);
    assert.deepEqual(newCode('L3: la cláusula ORDER BY genero está bien; usa GROUP BY para agrupar.', sql), []);
    assert.equal(guardField('siguiente_paso', 'Añadir GROUP BY genero a la consulta SQL.', failing, sql), 'Revisa la parte señalada y comprueba a mano qué valores toma en el caso que falla.');
    // Se retira solo la frase que dicta la cláusula: el concepto se conserva.
    assert.deepEqual(guardField('mejorar', ['L3: ORDER BY genero está bien, pero el problema está en la agrupación. Se necesita agregar GROUP BY genero.'], failing, sql),
      ['L3: ORDER BY genero está bien, pero el problema está en la agrupación.']);
    // Los elementos vacíos o con solo la referencia de línea se descartan.
    assert.deepEqual(guardField('mejorar', ['L2: return base * altura;', 'L3:', 'L7: '], failing, area), ['L2: compara lo que produce esta parte con la salida esperada del caso que falla.']);
  });

  test('una pista pierde las frases con código nuevo y nunca queda vacía', () => {
    assert.equal(guardHint('Mira la línea 2. El bucle debe seguir mientras i >= 1. ¿Qué valor toma i al final?', loop, 3), 'Mira la línea 2. ¿Qué valor toma i al final?');
    assert.match(guardHint('```js\nfor (let i = n; i >= 1; i--) {}\n```', loop, 2), /^Compara la salida esperada/);
    assert.match(guardHint('i >= 1', '', 1), /^Piensa qué concepto/);
  });
});

describe('informe de casos y verificación', () => {
  test('el informe es el del Laboratorio: se detiene en el primer fallo y recorta el error al código', () => {
    const clima = catalog.exercises.get('clima');
    assert.deepEqual(catalog.testReport(clima, [{output: 'frio\n'}, {output: 'estable\n'}, {output: 'calor\n'}]), {passed: 2, total: 4,
      detail: '✓ Caso 1 · Correcto\nfrio\n\n✓ Caso 2 · Correcto\nestable\n\n✗ Caso 3 · Revisa la salida\nEntrada:\n24\nSalida esperada:\nestable\nTu salida:\ncalor\n\n'});
    const error = catalog.testReport(clima, [{output: '', error: 'Traceback (most recent call last):\n  File "/lib/_base.py", line 1\n  File "<exec>", line 2\n    if t < 12\nSyntaxError: x'}]);
    assert.deepEqual(error, {passed: 0, total: 4, detail: '  File "<exec>", line 2\n    if t < 12\nSyntaxError: x'});
  });

  test('el servidor verifica SQL con sus casos y no ejecuta otros lenguajes', async () => {
    const sql = catalog.exercises.get('sql-por-genero');
    const right = async ({setup}) => ({output: sql.cases.find(([input]) => input === setup)[1] + '\n', notes: []});
    assert.deepEqual(await verifyExercise('sql-por-genero', 'SELECT 1', {run: right}).then(r => [r.passed, r.total]), [sql.cases.length, sql.cases.length]);
    const wrong = await verifyExercise('sql-por-genero', 'SELECT 1', {run: async () => ({output: 'genero | libros\nnovela | 5\n', notes: []})});
    assert.equal(wrong.passed, 0);
    assert.match(wrong.detail, /^✗ Caso 1 · Revisa la salida/);
    assert.equal(await verifyExercise('sql-por-genero', 'SELECT 1', {run: async () => ({busy: true, phase: 'carga', error: 'ocupado'})}), null);
    let called = false;
    assert.equal(await verifyExercise('clima', 'print(1)', {run: async () => { called = true; return {}; }}), null);
    assert.equal(called, false);
  });

  test('la solución completa exige una confirmación explícita desde un ejercicio', () => {
    assert.throws(() => buildChat({mode: 'solucion', message: 'Muéstramela', exerciseId: 'clima'}, PROFILES.balanced, null), /confírmalo/);
    assert.throws(() => buildChat({mode: 'solucion', message: 'Muéstramela', confirmar: true}, PROFILES.balanced, null), /confírmalo/);
    const {messages} = buildChat({mode: 'solucion', message: 'Muéstramela', exerciseId: 'clima', confirmar: true}, PROFILES.balanced, null);
    assert.match(messages[0].content, /solución completa/);
    const hint = buildChat({mode: 'pista', message: 'Ayuda', exerciseId: 'clima', nivel: 2}, PROFILES.fast, null).messages[0].content;
    assert.match(hint, /Pista 2 de 3 \(zona del problema\)/);
  });
});
