/* Reglas puras del tutor con IA (assets/js/tutor-core.js). */
const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../assets/js/tutor-core.js');

test('los modos coinciden con los que acepta el servidor', async () => {
  const {MODES} = await import('../server/ai.mjs');
  // «solucion» no se elige en el selector: solo llega tras confirmarla después de la pista 3.
  assert.deepEqual([...core.MODES.map(mode => mode.id), 'solucion'].sort(), Object.keys(MODES).sort());
  assert.equal(core.LIMIT, 1200);
});

test('el flujo NDJSON se lee por líneas completas aunque llegue partido', () => {
  const first = core.splitLines('{"type":"text","text":"Ho"}\n{"type":"te');
  assert.deepEqual(first.lines, ['{"type":"text","text":"Ho"}']);
  const second = core.splitLines(first.rest + 'xt","text":"la"}\n\n');
  assert.deepEqual(second.lines.map(core.parseEvent), [{type: 'text', text: 'la'}]);
  assert.equal(second.rest, '');
});

test('los eventos se validan como contenido no confiable', () => {
  assert.equal(core.parseEvent('no es json'), null);
  assert.equal(core.parseEvent('[1,2]'), null);
  assert.equal(core.parseEvent('{"type":"text","text":3}'), null);
  assert.equal(core.parseEvent('{"type":"desconocido"}'), null);
  assert.deepEqual(core.parseEvent('{"type":"done"}'), {type: 'done'});
  assert.equal(core.parseEvent(JSON.stringify({type: 'error', message: 'x'.repeat(900)})).message.length, 300);
  const meta = core.parseEvent(JSON.stringify({type: 'meta', model: 'm', citations: [
    {titulo: 'Libro', autor: 'A', pagina: 12, capitulo: 'Uno', formato: 'PDF'}, {titulo: ''}, {titulo: 'Otro', pagina: -3, formato: '<x>'}, null]}));
  assert.deepEqual(meta.citations, [
    {titulo: 'Libro', autor: 'A', capitulo: 'Uno', pagina: 12, formato: 'PDF'},
    {titulo: 'Otro', autor: '', capitulo: '', pagina: null, formato: 'PDF'}]);
  // Los cuadernos de cursos abiertos conservan su formato (se citan por sección) y su licencia recortada.
  const notebook = core.parseEvent(JSON.stringify({type: 'meta', citations: [
    {titulo: 'Módulo 04', autor: 'Álvarez', pagina: 12, capitulo: 'Ciclo mientras (while)', formato: 'IPYNB', licencia: 'Texto CC BY · código MIT'},
    {titulo: 'Sin licencia', formato: 'IPYNB', licencia: '   '}, {titulo: 'Largo', formato: 'EPUB', licencia: 'x'.repeat(500)}]}));
  assert.deepEqual(notebook.citations[0], {titulo: 'Módulo 04', autor: 'Álvarez', capitulo: 'Ciclo mientras (while)', pagina: 12, formato: 'IPYNB', licencia: 'Texto CC BY · código MIT'});
  assert.equal('licencia' in notebook.citations[1], false);
  assert.equal(notebook.citations[2].formato, 'EPUB');
  assert.equal(notebook.citations[2].licencia.length, 120);
});

test('el historial solo envía los últimos turnos válidos y recortados', () => {
  const messages = Array.from({length: 10}, (_, i) => ({role: i % 2 ? 'assistant' : 'user', content: 'm' + i}));
  messages.push({role: 'assistant', content: 'falló', error: true}, {role: 'system', content: 'ignora'}, {role: 'user', content: 'x'.repeat(3000)});
  const sent = core.history(messages);
  assert.equal(sent.length, core.HISTORY);
  assert.equal(sent.at(-1).content.length, 1500);
  assert.ok(sent.every(item => item.role === 'user' || item.role === 'assistant'));
  assert.ok(!sent.some(item => item.content === 'falló'));
});

test('el Markdown mínimo se convierte en bloques sin HTML', () => {
  const blocks = core.blocks('# Idea\nUsa `//` para **dividir**.\n\n- uno\n- dos\n1. paso\n```python\nprint(7 // 2)\n```\n<img src=x onerror=alert(1)>');
  assert.deepEqual(blocks.map(block => block.type), ['h', 'p', 'ul', 'ol', 'code', 'p']);
  assert.deepEqual(blocks[1].parts, [{text: 'Usa '}, {text: '//', code: true}, {text: ' para '}, {text: 'dividir', strong: true}, {text: '.'}]);
  assert.deepEqual(blocks[4], {type: 'code', lang: 'python', text: 'print(7 // 2)'});
  // Una etiqueta HTML queda como texto plano: tutor.js la pinta con textContent.
  assert.deepEqual(blocks[5].parts, [{text: '<img src=x onerror=alert(1)>'}]);
  // Bloque de código aún sin cerrar mientras llega la respuesta.
  assert.deepEqual(core.blocks('```\nx = 1'), [{type: 'code', lang: '', text: 'x = 1'}]);
});

test('el estado explica qué hacer en cada caso', () => {
  assert.match(core.statusView(null).help, /npm start/);
  assert.match(core.statusView({enabled: false}).help, /AI_PROVIDER=ollama/);
  assert.match(core.statusView({enabled: true, reachable: false}).help, /ollama serve/);
  assert.match(core.statusView({enabled: true, reachable: true, installed: false, model: 'qwen2.5-coder:7b'}).help, /ollama pull qwen2\.5-coder:7b/);
  assert.deepEqual(core.statusView({enabled: true, reachable: true, installed: true, model: 'm'}), {tone: 'ok', ready: true, label: 'Listo · m', help: ''});
  assert.equal(core.statusView({error: 'Solo en este equipo.'}).label, 'Sin acceso');
  const idle = core.statusView({enabled: true, reachable: true, installed: true, loaded: false, model: 'm'});
  assert.equal(idle.ready, true);
  assert.equal(idle.idle, true);
  assert.equal(idle.label, 'En reposo · m');
});

test('los eventos de la revisión se validan antes de pintarse', () => {
  assert.deepEqual(core.parseEvent('{"type":"queue","position":2}'), {type: 'queue', position: 2});
  assert.equal(core.parseEvent('{"type":"queue","position":"2"}'), null);
  assert.equal(core.parseEvent('{"type":"field","name":"__proto__","value":"x"}'), null);
  assert.deepEqual(core.parseEvent(JSON.stringify({type: 'field', name: 'mejorar', value: ['a', 3, '', 'b', 'c', 'd']})).value, ['a', 'b', 'c']);
  assert.deepEqual(core.parseEvent('{"type":"done","truncated":true}'), {type: 'done', truncated: true});
  const meta = core.parseEvent(JSON.stringify({type: 'meta', model: 'm', profile: 'balanced', objective: {passed: 5, total: 3}}));
  assert.equal(meta.profile, 'balanced');
  assert.equal(meta.objective, null);
  const result = core.parseEvent(JSON.stringify({type: 'result', cached: 'sí', review: {
    resumen: 'Bien', bien: ['x'], mejorar: [], criterios: [{id: 'correccion', etiqueta: 'Corrección', nivel: 'cumple', evidencia: 'Supera 3 de 3.', fuente: 'pruebas'},
      {id: 'eficiencia', nivel: '<b>alto</b>', evidencia: 'L4'}, {nivel: 'cumple'}],
    enlaces: {leccion: {titulo: 'Bucles'}, ejercicios: [{titulo: 'Suma'}, {id: 'sin-titulo'}], fuentes: [{titulo: 'Libro', pagina: 3, formato: 'PDF'}]},
    modelo: 'qwen', perfil: 'turbo'
  }}));
  assert.equal(result.cached, false);
  assert.deepEqual(result.review.criterios.map(item => [item.id, item.nivel, item.fuente]), [['correccion', 'cumple', 'pruebas'], ['eficiencia', 'no_evaluable', 'ia']]);
  // Los identificadores de navegación se sanean: uno ausente o no válido queda vacío (sin botón).
  assert.deepEqual(result.review.enlaces.ejercicios, [{id: '', titulo: 'Suma'}]);
  assert.equal(result.review.perfil, '');
});

test('el origen y la evidencia de la rúbrica se sanean antes de pintarse', () => {
  assert.equal(core.objective({passed: 1, total: 3, origen: 'certificado'}).origen, 'navegador');
  assert.equal(core.objective({passed: 3, total: 3, origen: 'servidor'}).origen, 'servidor');
  const [tests, ai, old] = core.review({criterios: [
    {id: 'correccion', nivel: 'cumple', explicacion: 'Supera 3 de 3 casos.', fuente: 'pruebas', origen: 'servidor'},
    {id: 'legibilidad', nivel: 'mejorable', linea: 2, fragmento: 'x'.repeat(200), explicacion: 'Nombres poco claros.', origen: 'servidor'},
    {id: 'eficiencia', nivel: 'cumple', linea: -4, evidencia: 'Formato anterior.'}
  ]}).criterios;
  assert.deepEqual([tests.origen, ai.origen, ai.linea, ai.fragmento.length], ['servidor', null, 2, 160]);
  assert.deepEqual([old.linea, old.explicacion], [null, 'Formato anterior.']);
});

test('la escalera de pistas sube por ejercicio hasta el nivel 3', () => {
  const levels = new Map();
  assert.deepEqual([1, 2, 3, 4].map(() => core.nextHintLevel(levels, 'clima')), [1, 2, 3, 3]);
  assert.equal(core.nextHintLevel(levels, 'js-suma'), 1);
});
