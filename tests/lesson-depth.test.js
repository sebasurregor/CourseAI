/* «Profundiza con tus libros» (assets/js/lesson-depth.js): cada lección tiene ideas propias y citas
   completas; ningún texto es tan largo como para ser una copia de un libro. */
const test = require('node:test');
const assert = require('node:assert/strict');
const lessonDepth = require('../assets/js/lesson-depth.js');
const curriculum = require('../assets/js/curriculum.js');

test('cada lección del currículo tiene su profundización', () => {
  for (const topic of curriculum.topics) assert.ok(lessonDepth[topic.id], 'falta ' + topic.id);
});

test('las citas indican libro, autor, apartado, página y qué mirar', () => {
  for (const [id, depth] of Object.entries(lessonDepth)) {
    assert.ok(depth.ideas.length >= 3, id);
    assert.ok(depth.sources.length >= 1, id);
    for (const source of depth.sources) {
      for (const field of ['title', 'author', 'where', 'focus']) assert.ok(typeof source[field] === 'string' && source[field].trim(), id + ' ' + field);
      if (source.url) assert.match(source.url, /^https:\/\//, id);
      else assert.ok(Number.isInteger(source.page) && source.page > 0, id + ' página');
    }
    assert.match(depth.question, /\?/, id + ' pregunta');
    assert.ok(typeof depth.search === 'string' && depth.search.length <= 200, id + ' búsqueda');
    assert.ok(Array.isArray(depth.temas), id + ' temas');
  }
});

test('solo hay resúmenes breves en español, sin fragmentos largos de los libros', () => {
  for (const [id, depth] of Object.entries(lessonDepth)) {
    const texts = [...depth.ideas, depth.question, ...depth.sources.filter(source=>!source.url).flatMap(source => [source.where, source.focus])];
    for (const text of texts) assert.ok(text.length <= 240, id + ': texto demasiado largo (' + text.length + ')');
    for (const idea of depth.ideas) assert.match(idea, /[áéíóúñ¿¡]|\b(el|la|los|las|un|una|de|que|es|se|en|con|para|si|por|su|sin|al|y|cada)\b/i, id + ': la idea debe estar redactada en español');
  }
});

test('los datos están congelados y no se pueden alterar desde la página', () => {
  assert.ok(Object.isFrozen(lessonDepth));
});
