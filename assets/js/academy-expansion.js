const academyExpansion = (() => {
  const local = typeof module !== 'undefined' && module.exports;
  const items = [
    ...(local ? require('./academy-javascript.js') : javascriptAcademy),
    ...(local ? require('./academy-sql.js') : sqlAcademy),
    ...(local ? require('./academy-compiled.js') : compiledAcademy)
  ];
  const topics = items.map(item => item.topic);
  const previous = new Map([
    ['JavaScript','Funciones y retornos básicos de Costa'],
    ['SQL','SELECT, orden, agregación y uniones de Archipiélago'],
    ['Go','Lectura de programas, terminal y tipos básicos'],
    ['Rust','Terminal, funciones y tipos básicos']
  ]);
  for (const topic of topics) {
    topic.requires = previous.get(topic.language);
    previous.set(topic.language,topic.short);
  }
  const workshops = items.flatMap(item => item.workshops);
  const depth = Object.fromEntries(items.map(item => [item.topic.id,item.depth]));
  const ids = language => topics.filter(topic => topic.language === language).map(topic => topic.id);
  return {topics, workshops, depth, ids};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = academyExpansion;
