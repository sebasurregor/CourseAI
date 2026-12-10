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
  const relatedTopics = {
    cadenas:['lc-008','lc-009','lc-010','lc-011','lc-012','lc-015','lc-023'],
    tuplas:['lc-047'],
    diccionarios:['lc-019','lc-042','lc-046','lc-047','lc-048','lc-049','lc-050'],
    conjuntos:['lc-041','lc-043','lc-044','lc-045'],
    busqueda:['lc-023','lc-025'],
    ordenamiento:['lc-022'],
    'js-buscar':['lc-023','lc-025'],
    'js-ordenar':['lc-022'],
    'js-map-set':['lc-041','lc-045']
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
  const codes = {Python:'python',JavaScript:'javascript',SQL:'sql',Go:'go',Rust:'rust'};
  function languagesFor(p) { return p.starters ? Object.keys(p.starters) : [codes[p.language] || 'python']; }
  function starterFor(p,lang) { return p.starters ? p.starters[lang] : p.starter + '\n'; }
  function consoleProgram(problem, source, test = true) {
    if (!test || !problem.consoleDriver) return source;
    // El cliente importa el archivo del alumno sin iniciar su consola. Todo vive en el Worker efímero.
    return 'from pathlib import Path\nfrom runpy import run_path\n' +
      'Path("gestor.py").write_text(' + JSON.stringify(source) + ', encoding="utf-8")\n' +
      'procesar = run_path("gestor.py")["procesar"]\n' + problem.consoleDriver;
  }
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
  /* Informe de los casos tal como lo muestra el Laboratorio. El mismo texto llega al revisor con IA,
     a la verificación del servidor y al benchmark: un único formato para todos. */
  /* Una salida enorme (por ejemplo, un ciclo que imprime sin parar) se muestra recortada: las primeras
     líneas, cuántas se omiten y las últimas. Solo afecta a lo que se muestra; la comparación usa la salida real. */
  function clipOutput(text, head = 40, tail = 10) {
    const lines = String(text || '').split('\n');
    if (lines.length <= head + tail + 1) return String(text || '');
    return [...lines.slice(0, head), '… ' + (lines.length - head - tail) + ' líneas omitidas …', ...lines.slice(-tail)].join('\n');
  }
  /* Motivo breve de un error para la línea de estado: la última línea del mensaje, hasta su primer punto. */
  function errorHeadline(result) {
    const last = String(result?.error || '').trim().split('\n').filter(line => line.trim()).pop() || '';
    const sentence = last.length > 100 && last.indexOf('. ') > 0 ? last.slice(0, last.indexOf('. ') + 1) : last;
    return sentence.trim().slice(0, 140);
  }
  function runTranscript(result) {
    const notes=result.notes?.length?(result.output?'\n':'')+result.notes.map(n=>'· '+n).join('\n')+'\n':'';
    return clipOutput(result.output)+notes+(result.stderr?'\nSalida de error:\n'+clipOutput(result.stderr):'');
  }
  function errorReport(result) {
    const userFrame=result.error.indexOf('  File "<exec>"');
    return runTranscript(result)+(userFrame<0?result.error:result.error.slice(userFrame));
  }
  function caseReport(number,ok,input,expected,result) {
    return (ok?'✓ ':'✗ ')+'Caso '+number+(ok?' · Correcto':' · Revisa la salida')+'\n'+(ok?'':'Entrada:\n'+input+'\nSalida esperada:\n'+expected+'\nTu salida:\n')+runTranscript(result)+'\n';
  }
  /* Resultado de probar los casos en orden: se detiene en el primer error o diferencia, como el Laboratorio. */
  function testReport(p,results) {
    let passed=0, detail='';
    for (const [index,[input,expected]] of p.cases.entries()) {
      const result=results[index];
      if(!result)break;
      if(result.error){detail+=errorReport(result);break;}
      const ok=matchesOutput(p,expected,String(result.output || '').trimEnd());
      detail+=caseReport(passed+1,ok,input,expected,result);
      if(!ok)break;
      passed++;
    }
    return {passed,total:p.cases.length,detail};
  }
  const exercises = new Map([...original,...external].map(p => [p.id,p]));
  function matchesTopic(p,id) {
    return p.topic === id || p.categoryId === id || (Object.hasOwn(relatedTopics,id) && relatedTopics[id].includes(p.id));
  }
  return {course, owner, original, external, sources, exercises, activities, statuses, languagesFor, starterFor, consoleProgram, caseId, matchesOutput, matchesTopic,
    runTranscript, errorReport, errorHeadline, clipOutput, caseReport, testReport};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = practiceCatalog;
