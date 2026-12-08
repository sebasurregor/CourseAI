/* Las variantes pueden apuntar a una misma ficha de origen. */
const practiceCatalog = (() => {
  const local = typeof module !== 'undefined' && module.exports;
  const course = local ? require('./curriculum.js') : curriculum;
  const original = local ? require('./problems.js') : problems;
  const owner = local ? require('./owner-catalog.js') : ownerCatalog;
  const guides = local ? require('./leetcode-guides.js') : leetcodeGuides;
  const sources = owner.sources;
  // Clasificación publicada en las páginas enlazadas del catálogo v1.
  const difficulty = new Map(Object.keys(sources).map(slug => [slug,slug === 'sort-an-array' ? 'Medium' : 'Easy']));
  const routeHints = {
    'lc-030':['Recorre el arreglo de instrucciones en su orden original.','Guarda un único contador y comprueba su valor tras cada elemento.'],
    'lc-018':['Compara una piedra con los caracteres de la cadena de joyas.','Cuenta cada posición coincidente de las piedras, respetando las mayúsculas.'],
    'lc-041':['Construye un conjunto con los tipos de joya.','Consulta el conjunto una vez por piedra. Las apariciones repetidas también cuentan.']
  };
  const external = owner.activities.map(([id,order,categoryId,source,variantTitle,variant,sameSourceAs]) => {
    const g = guides[id] ?? guides[source];
    const category = owner.categories.find(c => c.id === categoryId);
    const starters = {
      python:'def practicar(' + g.params + '):\n    # Escribe y prueba tu estrategia local.\n    pass\n',
      javascript:'function practicar(' + g.params + ') {\n  // Escribe y prueba tu estrategia local.\n}\n'
    };
    return {...g,hints:routeHints[id] ?? g.hints,id,order,source,difficulty:difficulty.get(source),title:variantTitle ?? sources[source].title,variant,sameSourceAs,
      category:category.name,categoryId,playlist:category.playlistUrl,starters};
  });
  const activities = ['concept','diagram','example','reading','comprehension','prediction','challenge','summary'];
  const statuses = {new:'Sin empezar',practicing:'En práctica',review:'Para repasar',reported:'Resuelto por mí'};
  // Los talleres propios declaran su lenguaje (Python, JavaScript o SQL); los de LeetCode, sus borradores.
  const codes = {Python:'python',JavaScript:'javascript',SQL:'sql'};
  function languagesFor(p) { return p.starters ? Object.keys(p.starters) : [codes[p.language] || 'python']; }
  function starterFor(p,lang) { return p.starters ? p.starters[lang] : p.starter + '\n'; }
  function caseId(pair) { return 'input:' + encodeURIComponent(pair[0]); }
  function matchesOutput(p,expected,output) {
    if (!p.source) return output.trimEnd() === expected;
    try {
      const result = JSON.parse(output);
      if (p.source === 'convert-the-temperature') {
        const values = JSON.parse(expected);
        return Array.isArray(result) && result.length === values.length && values.every((v,i) =>
          typeof result[i] === 'number' && Math.abs(result[i] - v) <= 0.00001);
      }
      return JSON.stringify(result) === expected;
    } catch { return false; }
  }
  const exercises = new Map([...original,...external].map(p => [p.id,p]));
  return {course, owner, original, external, sources, exercises, activities, statuses, languagesFor, starterFor, caseId, matchesOutput};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = practiceCatalog;
