/* Reglas puras del tutor con IA (assets/js/tutor-core.js). */
const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../assets/js/tutor-core.js');

test('los modos coinciden con los que acepta el servidor', async () => {
  const {MODES} = await import('../server/ai.mjs');
  assert.deepEqual(core.MODES.map(mode => mode.id).sort(), Object.keys(MODES).sort());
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
});
