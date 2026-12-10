
const javascriptAcademy = (() => {
  const {lesson, scenario, workshop, taskList} = typeof module !== 'undefined' && module.exports ? require('./academy-content.js') : academyContent;
  const mdn = 'https://developer.mozilla.org/en-US/docs/';
  // Cada transformación se prueba primero con una entrada y luego con un lote JSON.
  // Las salidas del lote conservan orden y cardinalidad, incluidos los registros descartados.
  function topic(id, name, concept, doc, question, options, answer, body, cases, flow, hints, details = {}) {
    const solution = typeof body === 'function' ? 'const resolver = '+body.toString()+';' :
      'function resolver(dato) {\n  ' + body.replaceAll('\n','\n  ') + '\n}';
    const input = JSON.stringify;
    const result = 'JSON.stringify(resolver(JSON.parse(prompt())))';
    const expected = ([, value]) => input(value);
    const commands = [
      ['guiado','Inicial',name + ' · Un caso', 'Lee un valor JSON y devuelve el resultado descrito.', 'console.log(' + result + ');',
        cases.map(pair => [input(pair[0]), expected(pair)])],
      ['reto','Intermedio',name + ' · Por lote', 'Lee un arreglo JSON y aplica la transformación a cada elemento. Conserva la posición de cada respuesta.',
        'const lote = JSON.parse(prompt());\nconsole.log(JSON.stringify(lote.map(resolver)));',
        [[input(cases.map(c=>c[0])), input(cases.map(c=>c[1]))], ['[]','[]'], [input([cases[1][0],cases[0][0],cases[1][0]]),input([cases[1][1],cases[0][1],cases[1][1]])]]]
    ];
    const workshops = commands.map(([suffix,level,title,entry,driver,fixtures]) => workshop(
      id+'-'+suffix,level,title,details.contract+' '+entry,
      details.shape+' Imprime JSON en una línea.',
      'function resolver(dato) {\n  // '+hints[0]+'\n  return null;\n}\n'+driver,
      solution+'\n'+driver,fixtures,hints,flow[1].explain
    ));
    const scenarios = cases.slice(0,2).map((pair,i)=>scenario(flow[i].labels,flow[i].explain,
      solution+'\nconsole.log(JSON.stringify(resolver('+input(pair[0])+')));',expected(pair)));
    const edge = cases[2];
    scenarios.push(scenario([], 'Sigue el valor que devuelve resolver para el nuevo dato.',
      solution+'\nconsole.log(JSON.stringify(resolver('+input(edge[0])+')));',expected(edge)));
    return lesson('JavaScript',id,name,concept,mdn+doc,question,options,answer,scenarios,workshops,{
      publisher:'MDN Web Docs', ...details, objective:details.contract, search: details.search || name
    });
  }
  const changes = (first, note, second, secondNote) => [{labels:first, explain:note},{labels:second, explain:secondNote}];
  const route = [
    topic('js-conversion','Conversiones explícitas','Number convierte texto. Comprueba Number.isFinite después de la conversión y rechaza el texto vacío antes de convertirlo a cero.',
      'Web/JavaScript/Guide/Grammar_and_types','¿Qué devuelve Number("") si se llama sin validar?',['0','null','NaN'],0,
      'const texto = dato.trim();\nconst valor = Number(texto);\nreturn texto && Number.isFinite(valor) ? valor : null;',
      [[' 2.5 ',2.5],['',null],['n/a',null],['0',0]],
      changes(['" 2.5 "','Number','2.5'],'El texto limpio representa un número finito.',['""','rechazar','null'],'La ausencia de texto no representa una cantidad.'),
      ['Separa texto vacío de cero.','Aplica Number.isFinite al valor ya convertido.'],
      {contract:'Convierte cada texto numérico. Devuelve null si está vacío o no es finito.',shape:'Dato de tipo string.',search:'boolean comparison selection'}),
    topic('js-scope','Scope y closures','Un closure retiene acceso a las variables de su ámbito exterior. Cada llamada a la fábrica crea una variable independiente.',
      'Web/JavaScript/Guide/Closures','¿Dos funciones creadas en llamadas distintas comparten el mismo contador?',['Sí, siempre','Cada llamada tiene su propio ámbito','Solo si se usa let'],1,
      'const crear = inicio => () => ++inicio;\nconst siguiente = crear(dato);\nreturn [siguiente(), siguiente()];',
      [[3,[4,5]],[0,[1,2]],[-2,[-1,0]]],
      changes(['inicio 3','dos llamadas','[4,5]'],'Cada llamada lee el contador actualizado.',['inicio 0','otro ámbito','[1,2]'],'La nueva fábrica empieza en cero.'),
      ['Deja inicio dentro de la fábrica.','Devuelve una función que lo incremente.'],
      {contract:'Crea un contador y devuelve sus dos primeros valores después de incrementarlo.',shape:'Dato entero.',why:'El parámetro inicio pertenece a cada llamada de crear.'}),
    topic('js-strings','Strings y porciones','Los strings son inmutables. slice(0, n) devuelve una porción y el límite derecho queda excluido.',
      'Web/JavaScript/Reference/Global_Objects/String/slice','¿Qué produce "mapa".slice(0, 2)?',['ma','map','pa'],0,
      'return dato.trim().slice(0,3).toLowerCase();', [[' Mar Abierto ','mar'],['A','a'],['','']],
      changes(['Mar Abierto','primeros 3','mar'],'Se recortan espacios exteriores y se normalizan las letras.',['A','límite 3','a'],'Un texto corto conserva todos sus caracteres.'),
      ['Limpia antes de cortar.','Usa slice con límite derecho 3.'],
      {contract:'Devuelve los primeros tres caracteres del texto limpio en minúsculas.',shape:'Texto formado por letras ASCII, espacios y números.'}),
    topic('js-arrays','Arrays y acceso por índice','Un array conserva la posición de cada elemento. Una lista vacía carece de extremos y necesita un tratamiento explícito.',
      'Web/JavaScript/Guide/Indexed_collections','¿Cuál es el último índice válido de una lista de longitud 4?',['4','3','5'],1,
      'return dato.length ? [dato[0],dato[dato.length-1]] : [];', [[[3,4,7],[3,7]],[[6],[6,6]],[[],[]]],
      changes(['[3,4,7]','índices 0 y 2','[3,7]'],'El último índice está una posición antes de length.',['[6]','mismo índice','[6,6]'],'Una sola posición sirve de ambos extremos.'),
      ['Comprueba length.','Resta uno para el último índice.'],
      {contract:'Devuelve un arreglo con primero y último, o [] cuando no haya elementos.',shape:'Array de números.'}),
    topic('js-objetos','Objetos y desestructuración','Desestructurar asigna campos a nombres locales. El valor por defecto se aplica a campos ausentes o undefined.',
      'Web/JavaScript/Reference/Operators/Destructuring','¿El valor por defecto sustituye también null?',['No','Sí','Solo para números'],0,
      'const {titulo, categoria = "general"} = dato;\nreturn titulo+" · "+categoria;',
      [[{titulo:'Leer',categoria:'clase'},'Leer · clase'],[{titulo:'Mapa'},'Mapa · general'],[{titulo:'Río',categoria:''},'Río · ']],
      changes(['ficha completa','desestructurar','Leer · clase'],'La categoría presente viaja a la etiqueta.',['sin categoría','defecto','Mapa · general'],'El campo ausente toma la categoría general.'),
      ['Lee titulo y categoria por nombre.','Define categoria con un valor por defecto.'],
      {contract:'Forma la etiqueta «título · categoría» usando general cuando falte el campo categoria.',shape:'Objeto con titulo string y categoria string opcional.',why:'El valor por defecto actúa sobre undefined. null es un valor presente.'}),
    topic('js-map-set','Map y Set','Set conserva valores distintos por pertenencia. Map asocia una clave a un valor y facilita contar frecuencias.',
      'Web/JavaScript/Guide/Keyed_collections','¿Cómo conservas la frecuencia de una etiqueta?',['Con un Set solo','Con un Map de etiqueta a cantidad','Con el largo de la primera cadena'],1,
      'const frecuencias = new Map();\nfor(const etiqueta of dato) frecuencias.set(etiqueta,(frecuencias.get(etiqueta) ?? 0)+1);\nreturn [new Set(dato).size, [...frecuencias.values()]];',
      [[['a','b','a'],[2,[2,1]]],[[],[0,[]]],[['A','a'],[2,[1,1]]]],
      changes(['a,b,a','Map / Set','2 etiquetas'],'La a tiene dos apariciones y b una.',['vacío','sin claves','0 etiquetas'],'La estructura comienza vacía.'),
      ['Usa Set para el número de etiquetas distintas.','Usa Map para conservar el orden de aparición y acumular.'],
      {contract:'Devuelve [número de etiquetas distintas, frecuencias por orden de primera aparición].',shape:'Array de etiquetas de texto.'}),
    topic('js-pipelines','map, filter y reduce','filter elige registros, map transforma los elegidos y reduce acumula con un valor inicial que también cubre el vacío.',
      'Web/JavaScript/Reference/Global_Objects/Array/reduce','¿Qué aporta el 0 inicial de reduce?',['Una fila extra','El resultado cuando no quedan elementos','Un filtro'],1,
      'return dato.filter(n=>n>0).map(n=>n*2).reduce((total,n)=>total+n,0);',
      [[[2,-1,4],12],[[-1,0],0],[[],0]],
      changes(['2,-1,4','doble positivo','12'],'Se elimina el -1 y se suman 4 y 8.',['-1,0','ningún positivo','0'],'El acumulador nunca se modifica.'),
      ['Filtra antes de duplicar.','Suma con un acumulador que comienza en cero.'],
      {contract:'Suma el doble de los números positivos.',shape:'Array de números.',search:'replace loop pipeline',
        references:[{title:'Refactoring',author:'Martin Fowler',edition:'2.ª ed., © 2019',id:'sha256:e2c27070d124',
          unit:'página',page:260,where:'«Replace Loop with Pipeline»',focus:'Compara el contrato del bucle con una secuencia de transformaciones.'}]}),
    topic('js-buscar','Búsqueda por condición','find recorre los elementos hasta la primera coincidencia y devuelve undefined si termina sin encontrarla.',
      'Web/JavaScript/Reference/Global_Objects/Array/find','¿Qué se obtiene si no hay coincidencia?',['undefined','El último registro','Un array vacío'],0,
      'return dato.find(n=>n>=10) ?? null;', [[[3,12,20],12],[[1,9],null],[[10],10]],
      changes(['3,12,20','primero ≥ 10','12'],'El recorrido termina en 12.',['1,9','sin coincidencia','null'],'El programa usa null para representar la ausencia.'),
      ['Haz que la función de búsqueda devuelva un booleano.','Usa ?? para representar la ausencia.'],
      {contract:'Devuelve el primer número mayor o igual que diez, o null.',shape:'Array de números.'}),
    topic('js-ordenar','Ordenamiento con comparador','sort modifica el arreglo original. Una copia superficial basta cuando solo quieres reordenar números.',
      'Web/JavaScript/Reference/Global_Objects/Array/sort','¿Qué evita que sort cambie el arreglo recibido?',['Ordenar la copia','Ordenar dos veces','Omitir el comparador'],0,
      'return [...dato].sort((a,b)=>a-b);', [[[10,2,2],[2,2,10]],[[],[]],[[0,-2],[-2,0]]],
      changes(['10,2,2','comparador','2,2,10'],'La resta compara magnitudes, independientemente del número de dígitos.',['vacío','ordenar','vacío'],'La operación conserva cero elementos.'),
      ['Copia primero con spread.','La resta a - b devuelve un comparador numérico.'],
      {contract:'Ordena de menor a mayor sin modificar el arreglo recibido.',shape:'Array de números.'}),
    topic('js-flechas','Funciones flecha y retornos','Una expresión después de => se devuelve directamente. Con un bloque necesitas return. Envuelve un literal de objeto entre paréntesis.',
      'Web/JavaScript/Reference/Functions/Arrow_functions','¿Qué forma devuelve directamente un objeto?',['x => { x }','x => ({x})','x => { console.log(x) }'],1,
      'const ficha = x => ({doble: x*2});\nreturn ficha(dato);', [[2,{doble:4}],[0,{doble:0}],[-1,{doble:-2}]],
      changes(['2','ficha(2)','doble: 4'],'Los paréntesis fuerzan que las llaves formen un objeto.',['0','ficha(0)','doble: 0'],'El retorno explícito de un valor funciona también con cero.'),
      ['Conserva los paréntesis del literal.','Distingue el dato de entrada de la propiedad doble.'],
      {contract:'Devuelve un objeto con la propiedad doble.',shape:'Dato de tipo number.'}),
    topic('js-spread','Spread y parámetros rest','Spread expande valores donde se esperan argumentos. Rest recoge los argumentos sobrantes en un arreglo.',
      'Web/JavaScript/Reference/Operators/Spread_syntax','En function sumar(...xs), ¿qué es xs?',['El primer número','Un arreglo','Un texto'],1,
      'const sumar = (...xs) => xs.reduce((t,n)=>t+n,0);\nreturn sumar(...dato);', [[[2,4],6],[[],0],[[0,-3],-3]],
      changes(['[2,4]','expandir','6'],'Los dos elementos pasan como argumentos.',['[]','sin argumentos','0'],'Rest produce un arreglo vacío.'),
      ['Usa spread al llamar.','Usa rest en la lista de parámetros.'],
      {contract:'Suma usando una función variádica y devuelve cero para un array vacío.',shape:'Array de números.'}),
    topic('js-modulos','Límites de módulos','Un módulo ES expone nombres con export e importa dependencias con import. En el laboratorio, una función con una interfaz pequeña representa esa frontera dentro de un solo archivo.',
      'Web/JavaScript/Guide/Modules','¿Qué decide export?',['Qué nombres publica el módulo','Qué se imprime','Qué ramas se ejecutan'],0,
      'const unidad = {aMinutos: dias => dias*1440};\nreturn unidad.aMinutos(dato);', [[2,2880],[0,0],[0.5,720]],
      changes(['2 días','aMinutos','2880'],'El consumidor usa la función pública.',['0 días','misma interfaz','0'],'El límite del módulo se mantiene con otro dato.'),
      ['Define la función de conversión por separado.','Invócala desde el consumidor.'],
      {contract:'Separa una conversión de días a minutos de su consumidor.',shape:'Número de días.',reading:'En una carpeta propia, exporta aMinutos desde unidades.mjs e impórtala con import { aMinutos } from "./unidades.mjs". Ejecuta node demo.mjs. En el taller se practica la frontera dentro de un archivo.'}),
    topic('js-excepciones','Excepciones y JSON válido','JSON.parse puede lanzar SyntaxError. Captura la excepción cerca de la lectura y diferencia fallo de formato y valor vacío válido.',
      'Web/JavaScript/Guide/Control_flow_and_error_handling','¿Qué diferencia [] de una cadena con solo [?',['El primer JSON es válido','Ambos son inválidos','El segundo es un array vacío'],0,
      'try { const valor = JSON.parse(dato); return {ok:true,valor}; }\ncatch (error) { if (!(error instanceof SyntaxError)) throw error; return {ok:false}; }',
      [['[]',{ok:true,valor:[]}],['[',{ok:false}],['null',{ok:true,valor:null}]],
      changes(['[]','JSON.parse','ok'],'El array vacío es válido.',['[','SyntaxError','error'],'La respuesta informa que el texto no tenía formato JSON.'),
      ['Coloca solo el análisis JSON en el bloque try.','Usa un objeto para distinguir éxito y error.'],
      {contract:'Devuelve {ok:true,valor} para un documento válido o {ok:false} para JSON mal formado.',shape:'Texto JSON o texto inválido.'}),
    topic('js-composicion','Clases y composición','Una clase puede recibir un colaborador en su constructor. Inyectar el colaborador permite probar la regla con datos sencillos.',
      'Web/JavaScript/Guide/Using_classes','¿Qué representa que una agenda tenga un contador?',['Composición','Herencia','Coerción'],0,
      'class Agenda { constructor(contador) { this.contador = contador; } abiertas(tareas) { return this.contador(tareas); } }\nreturn new Agenda(tareas=>tareas.filter(t=>!t).length).abiertas(dato);',
      [[[true,false,false],2],[[],0],[[true],0]],
      changes(['tareas','contador','2 abiertas'],'La agenda delega en una función.',['sin tareas','mismo contador','0'],'Puedes cambiar el colaborador sin tocar la agenda.'),
      ['Recibe la operación por el constructor.','Separa contar de guardar estado.'],
      {contract:'Usa una agenda que delegue el conteo de tareas abiertas.',shape:'Array booleano con true para cerradas.'}),
    topic('js-async','Promesas y async/await','Una función async devuelve una promesa. await reanuda la función con el resultado o lanza el rechazo. El Worker de RoadCode toma la salida al terminar el script síncrono.',
      'Web/JavaScript/Guide/Using_promises','¿Cómo se entrega un fallo al usar await?',['Como cero','Mediante una excepción ante rechazo','Como una cadena vacía'],1,
      'return dato.ok ? "resuelta:"+dato.valor : "rechazada";', [[{ok:true,valor:4},'resuelta:4'],[{ok:false},'rechazada'],[{ok:true,valor:0},'resuelta:0']],
      changes(['éxito','await','valor'],'La simulación compara la rama de resolución.',['fallo','catch','rechazo'],'La simulación compara la rama de rechazo.'),
      ['Separa el estado del valor, que puede ser cero.','En una función async real usa try y catch alrededor de await.'],
      {contract:'Clasifica resultados asíncronos simulados.',shape:'Objeto {ok:boolean,valor?:number}.',demonstration:'Simulación de resolución y rechazo. La ejecución de await se practica fuera del laboratorio.',reading:'En un archivo demo.mjs escribe async function cargar(ok) { if (!ok) throw Error("fallo"); return 4; }. Llama dos veces con await dentro de try/catch y contrasta ambos resultados con node demo.mjs.'}),
    topic('js-dom','DOM como representación','El DOM es el árbol de nodos del documento. En una vista real se asigna texto con textContent. El taller transforma datos en una descripción de la vista.',
      'Learn_web_development/Core/Scripting/DOM_scripting','¿Qué propiedad inserta texto literal?',['innerHTML','textContent','outerHTML'],1,
      'return {tag:"li",text:dato};', [['<b>Río</b>',{tag:'li',text:'<b>Río</b>'}],['',{tag:'li',text:''}],['A',{tag:'li',text:'A'}]],
      changes(['<b>Río</b>','texto literal','li'],'El usuario vería las etiquetas como caracteres.',['""','texto vacío','li'],'El descriptor conserva el tipo de nodo.'),
      ['Elige la etiqueta aparte del contenido.','Trata texto importado como dato.'],
      {contract:'Describe un nodo de lista con tag y text, conservando el contenido literal.',shape:'Texto de entrada.',demonstration:'El descriptor simula un nodo DOM. Tu código se ejecuta en el Worker.'}),
    topic('js-eventos','Eventos y estado de interfaz','Un evento produce una intención. El manejador entrega esa intención a una regla y la vista se actualiza a partir del nuevo estado.',
      'Learn_web_development/Core/Scripting/Events','¿Qué puede compartir el clic con el teclado?',['La lógica que cambia el estado','El objeto Event exacto','El botón físico'],0,
      'let estado = false;\nfor(const evento of dato) if (evento === "activar") estado = !estado;\nreturn estado;',
      [[['activar','foco'],true],[[],false],[['activar','activar'],false]],
      changes(['activar → foco','reduce eventos','activo'],'El foco no cambia la selección.',['sin eventos','estado inicial','inactivo'],'El estado inicial se conserva.'),
      ['Define qué eventos alteran la selección.','Invierte el booleano al activar.'],
      {contract:'Aplica una secuencia simulada de eventos. Alterna el estado al recibir activar.',shape:'Array de nombres de eventos.',demonstration:'Eventos representados mediante datos, sin acceso al DOM.'}),
    topic('js-formularios','Formularios y accesibilidad','Un formulario con etiqueta, botón nativo y un mensaje específico se puede usar con teclado y tecnologías de asistencia. Asocia el error al campo y conserva la entrada.',
      'Learn_web_development/Extensions/Forms/Form_validation','¿Qué ayuda a corregir un campo inválido?',['Un borde rojo sin texto','Identificar el campo y explicar qué corregir','Borrar el valor'],1,
      'const titulo = dato.trim();\nreturn titulo ? {titulo,error:null} : {titulo,error:"Escribe un título"};',
      [[' Sol ',{titulo:'Sol',error:null}],[' ',{titulo:'',error:'Escribe un título'}],['0',{titulo:'0',error:null}]],
      changes(['" Sol "','validar','Sol'],'La acción obtiene un título limpio.',['espacios','validar','mensaje'],'Un error describe qué falta.'),
      ['Recorta antes de validar.','Devuelve el título y el mensaje como campos separados.'],
      {contract:'Devuelve un modelo de campo con titulo y error. Para texto vacío usa «Escribe un título».',shape:'Texto de entrada.',demonstration:'Validación del modelo del formulario. La lección ofrece un formulario declarativo.'}),
    topic('js-http','HTTP, respuestas y API','HTTP separa método, ruta y respuesta. fetch puede resolver con un estado 404. Comprueba el código antes de usar el cuerpo de la respuesta.',
      'Web/API/Fetch_API/Using_Fetch','¿Qué debes revisar además de que la promesa se resolvió?',['El código de estado','El tamaño del monitor','La posición del cursor'],0,
      'return dato.estado >= 200 && dato.estado < 300 ? dato.datos : null;',
      [[{estado:200,datos:['leer']},['leer']],[{estado:404,datos:['error']},null],[{estado:204,datos:null},null]],
      changes(['200','leer respuesta','lista'],'El código indica éxito.',['404','tratar fallo','null'],'El modelo evita presentar el cuerpo de error como datos.'),
      ['Incluye 200 y excluye 300.','No uses el cuerpo si el estado indica fallo.'],
      {contract:'Interpreta una respuesta simulada. Devuelve datos para 2xx o null.',shape:'Objeto con estado y datos.',demonstration:'Respuesta HTTP sintética. El Worker bloquea solicitudes de red.'})
  ];
  const commands = [
    ['ALTA','Leer'],
    ['CIERRA','Leer'],
    ['ALTA',' mapa ']
  ];
  const project = topic('js-proyecto','Proyecto · Bandeja de tareas',
    'Una interfaz puede reducir una secuencia de acciones a un estado final. Valida cada título, conserva el orden y entrega una copia apta para una vista.',
    'Learn_web_development/Core/Scripting/Events','¿Qué debería probarse después de rechazar una alta?',['El estado posterior y el mensaje','El color del botón','El ancho del navegador'],0,
    taskList,
    [[commands,[{titulo:'Leer',hecha:true},{titulo:'mapa',hecha:false}]],
      [[['ALTA',' '],['CIERRA','sin alta']],[]],
      [[['ALTA','A'],['CIERRA','A'],['ALTA','  A '],['BORRA','A']],[{titulo:'A',hecha:true}]],
      [[['ALTA','abcdefghijklmnopqrst'],['ALTA','abcdefghijklmnopqrstu']],[{titulo:'abcdefghijklmnopqrst',hecha:false}]]],
    changes(['alta y cierre','reglas puras','dos fichas'],'El cierre afecta solo a la ficha que ya existe.', ['órdenes inválidas','reglas puras','lista vacía'],'Las órdenes inválidas conservan el estado inicial.'),
    ['Empieza con casos de alta duplicada y cierre ausente.','Un Map conserva la primera posición de cada título.'],
    {contract:'Produce el estado final. ALTA agrega abierta y CIERRA marca hecha. Ignora acciones desconocidas, duplicados, cierres ausentes y títulos vacíos o mayores de 20 caracteres.',
      shape:'Array de pares [acción, texto]. Devuelve el array de objetos {titulo,hecha} en orden de alta.',
      demonstration:'El formulario de la lección ejecuta una demostración propia. Los casos evalúan tu lógica con eventos sintéticos.'});
  return [...route,project];
})();
if (typeof module !== 'undefined' && module.exports) module.exports = javascriptAcademy;
