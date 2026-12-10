/* «Profundiza con tus libros»: ideas redactadas para la academia (no copiadas) y citas exactas de
   la colección personal (libro, capítulo o apartado y página del PDF), elegidas con el índice local.
   Aquí no hay texto de los libros: solo referencias para ir a leer y una pregunta para pensar.
   `search` y `temas` alimentan la búsqueda opcional en el índice privado (/api/library/search). */
const lessonDepth = (() => {
  /* Obras citadas con datos comprobados en sus páginas de créditos o cabeceras (índice privado).
     `id` es el inicio del SHA-256 del archivo de la colección: identifica la copia exacta citada.
     `offset` convierte la página del PDF en la página impresa cuando se comprobó en varias páginas.
     tools/verify-references.mjs vuelve a comprobar cada cita contra el índice. */
  const BOOKS = {
    lpthw5: {title: 'Learn Python the Hard Way', author: 'Zed A. Shaw', edition: '5.ª ed. (2024)', id: 'sha256:5ac88a52001c', offset: 21},
    distilled: {title: 'Python Distilled', author: 'David M. Beazley', edition: 'Pearson, © 2022', id: 'sha256:0bbc325c8a46', offset: 15},
    fluent2: {title: 'Fluent Python', author: 'Luciano Ramalho', edition: '2.ª ed. (2022)', id: 'sha256:db97c77518c6'},
    cleancode: {title: 'Clean Code', author: 'Robert C. Martin', edition: 'Pearson, © 2009', id: 'sha256:e4b6946bf0b8'},
    progit: {title: 'Pro Git', author: 'Scott Chacon y Ben Straub', edition: '2.ª ed., versión 2.1.403 (2023)', id: 'sha256:14cb93d6e566',
      license: 'CC BY-NC-SA 3.0'},
    pragmatic2: {title: 'The Pragmatic Programmer', author: 'David Thomas y Andrew Hunt', edition: '20.º aniversario, © 2020', id: 'sha256:378292803591'},
    liang11: {title: 'Introduction to Java Programming and Data Structures', author: 'Y. Daniel Liang', edition: '11.ª ed. global (2019)', id: 'sha256:e3d7c5836d35', offset: 2},
    refactoring2: {title: 'Refactoring', author: 'Martin Fowler', edition: '2.ª ed., © 2019', id: 'sha256:e2c27070d124'},
    sqlcook2: {title: 'SQL Cookbook', author: 'Anthony Molinaro y Robert de Graaf', edition: '2.ª ed., © 2021', id: 'sha256:d00f37196ebb', offset: 23},
    dbmortals: {title: 'Database Design for Mere Mortals', author: 'Michael J. Hernandez', edition: '3.ª ed. (2013)', id: 'sha256:80c97aeeff5f', offset: 45},
    highmysql4: {title: 'High Performance MySQL', author: 'Silvia Botros y Jeremy Tinley', edition: '4.ª ed., © 2022', id: 'sha256:6eb3c7afb735'},
    mysqlcook3: {title: 'MySQL Cookbook', author: 'Paul DuBois', edition: '3.ª ed. (2014)', id: 'sha256:6070a5dcf832', offset: 28},
    dbsolutions: {title: 'Beginning Database Design Solutions', author: 'Rod Stephens', edition: 'Wiley, © 2009', id: 'sha256:87b4fc321663'},
    pa04: {title: 'Pensamiento Algorítmico · Módulo 04: Estructuras de control de flujo', author: 'Carlos Alberto Álvarez Henao (EAFIT)', edition: 'versión 2024/01',
      id: 'sha256:077aa20c1af6', unit: 'sección', license: 'Texto CC BY · código MIT'},
    pa05: {title: 'Pensamiento Algorítmico · Módulo 05: Funciones y Módulos', author: 'Carlos Alberto Álvarez Henao (EAFIT)', edition: 'versión 2024/01',
      id: 'sha256:f8ff9a9abfaf', unit: 'sección', license: 'Texto CC BY · código MIT'},
    pa06: {title: 'Pensamiento Algorítmico · Módulo 06: Tuplas y Listas', author: 'Carlos Alberto Álvarez Henao (EAFIT)', edition: 'versión 2024/01',
      id: 'sha256:102d0ad547ef', unit: 'sección', license: 'Texto CC BY · código MIT'},
    pa07: {title: 'Pensamiento Algorítmico · Módulo 07: Diccionarios', author: 'Carlos Alberto Álvarez Henao (EAFIT)', edition: 'versión 2024/01',
      id: 'sha256:918abd0828e1', unit: 'sección', license: 'Texto CC BY · código MIT'},
    pa09: {title: 'Pensamiento Algorítmico · Módulo 09: Algoritmos de Ordenamiento y Búsqueda', author: 'Carlos Alberto Álvarez Henao (EAFIT)', edition: 'versión 2024/01',
      id: 'sha256:4a74e6fe6668', unit: 'sección', license: 'Texto CC BY · código MIT'},
    eda1pilas: {title: 'Estructura de Datos y Algoritmos I · Pilas y Colas', author: 'Carlos Alberto Álvarez Henao (EAFIT)', edition: 'versión 2024',
      id: 'sha256:eceb3ca7ccb5', unit: 'sección', license: 'Texto CC BY · código MIT'}
  };
  /* Las páginas que abren un capítulo no llevan número impreso: ahí se omite (printed: false). */
  function cite(key, where, page, focus, {printed = true} = {}) {
    const book = BOOKS[key];
    const source = {title: book.title, author: book.author, edition: book.edition, id: book.id, unit: book.unit || 'página', where, page, focus};
    if (book.offset && printed) source.printed = page - book.offset;
    if (book.license) source.license = book.license;
    return Object.freeze(source);
  }
  const expansion = typeof module !== 'undefined' && module.exports ? require('./academy-expansion.js') : academyExpansion;
  return Object.freeze({
  ...expansion.depth,
  'criterios-aceptacion': {
    ideas: ["La primera alta cambia la colección.","El duplicado conserva la cantidad anterior.","Convierte una petición de alta en resultados que puedas comprobar."],
    sources: [cite('pragmatic2', '«The Requirements Pit»', 262, 'Convierte una petición de alta en resultados que puedas comprobar.'), cite('pragmatic2', '«Test to Code»', 232, 'La primera alta cambia la colección.')],
    question: '¿Cómo descubrirías un duplicado que altera otra tarea?',
    search: 'requirements', temas: ['python']
  },
  'capas-aplicacion': {
    ideas: ["El adaptador limpia el título y crea una tarea abierta.","La vista usa el estado actual sin sustituir el título.","Sigue una orden desde el texto hasta una entidad y su representación."],
    sources: [cite('cleancode', '«Boundaries»', 144, 'Sigue una orden desde el texto hasta una entidad y su representación.'), cite('distilled', '«Avoiding Inheritance via Functions»', 181, 'El adaptador limpia el título y crea una tarea abierta.')],
    question: '¿Quién debería conocer el formato JSON y por qué?',
    search: 'boundaries', temas: ['python']
  },
  'validar-ordenes': {
    ideas: ["Una entrada válida llega a la regla.","El controlador transforma el error en una respuesta.","Rechaza una entrada incorrecta sin modificar datos válidos."],
    sources: [cite('cleancode', '«Error Handling»', 134, 'Rechaza una entrada incorrecta sin modificar datos válidos.'), cite('distilled', '«Exceptions»', 79, 'Una entrada válida llega a la regla.')],
    question: '¿Qué estado debe conservarse después del primer registro inválido?',
    search: 'error handling', temas: ['python']
  },
  'refactorizar-reglas': {
    ideas: ["El caso vacío conserva su salida.","El caso no vacío conserva una salida distinta.","Extrae una regla compartida y comprueba que preserva el comportamiento."],
    sources: [cite('pragmatic2', '«Refactoring»', 227, 'Extrae una regla compartida y comprueba que preserva el comportamiento.'), cite('cleancode', '«Refactoring»', 203, 'El caso vacío conserva su salida.')],
    question: '¿Qué caso límite conservarías antes de extraer una regla?',
    search: 'refactoring', temas: ['python']
  },
  'pruebas-integradas': {
    ideas: ["La regla recibe una lista ya construida.","El segundo escenario añade la conversión JSON antes de contar.","Distingue el fallo de una regla del fallo en la conexión con JSON."],
    sources: [cite('cleancode', '«Unit Tests»', 152, 'Distingue el fallo de una regla del fallo en la conexión con JSON.'), cite('pragmatic2', '«Property-Based Testing»', 242, 'La regla recibe una lista ya construida.')],
    question: '¿Qué fallo podría escapar a una prueba que solo usa listas?',
    search: 'unit tests', temas: ['python']
  },
  'entrega-reproducible': {
    ideas: ["Sin configuración se elige la ruta documentada.","La configuración explícita tiene prioridad.","Describe cómo iniciar el programa y repetir una prueba con un estado conocido."],
    sources: [cite('distilled', '«configparser»', 291, 'Describe cómo iniciar el programa y repetir una prueba con un estado conocido.'), cite('distilled', '«File Input and Output»', 27, 'Sin configuración se elige la ruta documentada.')],
    question: '¿Cómo reproducirías un fallo en otra carpeta?',
    search: 'configuration files', temas: ['python']
  },
  'clase-instancia': {
    ideas: ["Dos instancias conservan títulos independientes.","Dos nombres pueden señalar la misma instancia.","El método usa self para actuar sobre el libro que lo recibe."],
    sources: [cite('distilled', '«The class Statement»', 169, 'Dos instancias conservan títulos independientes.'), cite('distilled', '«Instances»', 170, 'Dos nombres pueden señalar la misma instancia.')],
    question: '¿Cómo mostrarías que dos nombres apuntan al mismo libro?',
    search: 'class instances', temas: ['python']
  },
  'estado-prestamo': {
    ideas: ["La primera solicitud cambia la disponibilidad.","Repetir la solicitud deja el ejemplar ocupado.","El constructor se ejecuta al crear cada ejemplar."],
    sources: [cite('distilled', '«Instances»', 170, 'La primera solicitud cambia la disponibilidad.'), cite('distilled', '«Attribute Access»', 171, 'Repetir la solicitud deja el ejemplar ocupado.')],
    question: '¿Qué secuencia de dos llamadas revela un préstamo duplicado?',
    search: 'instance attributes', temas: ['python']
  },
  'propiedad-validada': {
    ideas: ["Llegar exactamente al límite es válido.","Un rechazo preserva la cantidad anterior.","Una propiedad permite leer sin exponer un setter."],
    sources: [cite('distilled', '«Data Encapsulation»', 191, 'Llegar exactamente al límite es válido.'), cite('distilled', '«Properties»', 195, 'Un rechazo preserva la cantidad anterior.')],
    question: '¿Cómo comprobarías que una validación fallida conserva la cantidad?',
    search: 'properties encapsulation', temas: ['python']
  },
  'componer-catalogo': {
    ideas: ["El catálogo A responde por su propia colección.","Cambiar el colaborador cambia el resultado sin cambiar el mostrador.","La composición permite cambiar el catálogo durante una prueba."],
    sources: [cite('distilled', '«Inheritance»', 175, 'El catálogo A responde por su propia colección.'), cite('distilled', '«Avoiding Inheritance via Composition»', 178, 'Cambiar el colaborador cambia el resultado sin cambiar el mostrador.')],
    question: '¿Qué necesitaría ofrecer un catálogo sustituto?',
    search: 'inheritance composition', temas: ['python']
  },
  'reglas-puras': {
    ideas: ["El adaptador interpreta los campos del documento.","La misma regla puede probarse directamente.","Una regla pura se prueba sin archivos ni impresiones."],
    sources: [cite('distilled', '«Avoiding Inheritance via Functions»', 181, 'El adaptador interpreta los campos del documento.'), cite('distilled', '«read_portfolio»', 47, 'La misma regla puede probarse directamente.')],
    question: '¿Cómo probarías el cálculo antes de decidir el formato del archivo?',
    search: 'functions composition', temas: ['python']
  },
  'probar-colaboracion': {
    ideas: ["Una operación válida modifica el objeto recibido.","La solicitud inválida deja intacta la copia.","El rechazo debe preservar el estado del colaborador."],
    sources: [cite('distilled', '«Assertions»', 92, 'Una operación válida modifica el objeto recibido.'), cite('distilled', '«Composition»', 178, 'La solicitud inválida deja intacta la copia.')],
    question: '¿Qué observarías después de una excepción para detectar un cambio indebido?',
    search: 'testing assertions', temas: ['python']
  },
  'modulos-programa': {
    ideas: [
      "El módulo define los nombres que otros archivos pueden importar.",
      "Una función que recibe datos como argumentos resulta fácil de probar.",
      "La guarda __main__ separa la ejecución del programa de la importación."
    ],
    sources: [
      cite('distilled', '«Modules and Packages»', 240, 'Identifica dónde se ejecuta el código de nivel superior.', {printed: false}),
      cite('distilled', '«Modules»', 45, 'Localiza los nombres que un módulo pone a disposición del programa.')
    ],
    question: '¿Qué ocurriría al importar una función si hubiera una lectura de teclado fuera de la guarda?',
    search: 'modules import', temas: ['python']
  },
  'archivos-texto': {
    ideas: [
      "El modo de apertura determina el destino del contenido anterior.",
      "Cerrar la escritura antes de releer permite observar el resultado completo.",
      "Una línea vacía y un archivo sin líneas representan observaciones diferentes."
    ],
    sources: [
      cite('distilled', '«File Input and Output»', 27, 'Sigue el recorrido de las líneas dentro del bloque with.'),
      cite('lpthw5', '«Reading and Writing Files»', 75, 'Identifica qué operación reemplaza el contenido previo.')
    ],
    question: '¿Cómo distinguirías una bitácora con una observación vacía de una sin observaciones?',
    search: 'file input output', temas: ['python']
  },
  'json-csv': {
    ideas: [
      "Un campo CSV entrecomillado puede incluir el separador.",
      "El formato JSON distingue texto, números y valores booleanos.",
      "Convertir los importes después de leer la fila conserva intactos los nombres."
    ],
    sources: [
      cite('distilled', '«read_portfolio»', 47, 'Observa cuándo convierte los campos de cada fila CSV.'),
      cite('fluent2', '«from_json»', 562, 'Examina qué tipo se espera después de deserializar.')
    ],
    question: '¿Qué fila escribirías para detectar un lector que divide el CSV con split por comas?',
    search: 'csv reader json loads', temas: ['python']
  },
  'excepciones-depuracion': {
    ideas: [
      "La última línea del traceback identifica el tipo de error.",
      "El marco de la llamada conserva la pista sobre qué función recibió el dato.",
      "Una entrada mínima facilita repetir el fallo después de corregirlo."
    ],
    sources: [
      cite('distilled', '«Exceptions»', 79, 'Relaciona el tipo de excepción con el manejador que recibe el control.'),
      cite('lpthw5', '«Designing and Debugging»', 167, 'Busca cómo reducir el problema antes de cambiar el código.')
    ],
    question: '¿Qué dato inspeccionarías si una función falla únicamente cuando recibe texto vacío?',
    search: 'exceptions debugging', temas: ['python']
  },
  'pruebas-limites': {
    ideas: [
      "Un resultado esperado se deriva del requisito.",
      "Probar ambos lados de un umbral revela errores de inclusión.",
      "Conservar un contraejemplo protege la corrección ante futuros cambios."
    ],
    sources: [
      cite('distilled', '«Assertions»', 92, 'Observa cuándo falla una afirmación.'),
      cite('lpthw5', '«Automated Testing»', 273, 'Identifica la función que comprueba el comportamiento de otra.')
    ],
    question: '¿Qué caso agregarías si todas las pruebas actuales usan valores estrictamente dentro del rango?',
    search: 'assertions automated testing', temas: ['python']
  },
  entorno: {
    ideas: [
      'El intérprete lee tu archivo de arriba abajo y ejecuta cada línea en orden; si una falla, las siguientes no llegan a ejecutarse.',
      'El modo interactivo sirve para probar una idea suelta; el archivo .py es lo que se guarda, se repite y se comparte.',
      'El mensaje de error indica el archivo y la línea: es la primera pista, no un castigo.'
    ],
    sources: [
      cite('distilled', 'Cap. 1 «Python Basics», §1.1 «Running Python»', 16, 'Compara el intérprete interactivo con la ejecución de un archivo.'),
      cite('lpthw5', 'Ejercicio 0 «Gearing Up»', 23, 'Sigue la preparación del editor y la terminal en tu sistema.')
    ],
    question: '¿Qué cambia entre escribir una línea en el intérprete interactivo y ejecutarla dentro de un archivo?',
    search: 'running python interpreter terminal program', temas: ['python']
  },
  variables: {
    ideas: [
      'Una variable se parece más a una etiqueta pegada a un valor que a una caja: asignar no copia el valor, solo le pone un nombre.',
      'El tipo pertenece al valor, no al nombre: la misma etiqueta puede apuntar después a un texto o a un número.',
      'Un buen nombre explica para qué sirve el dato; si necesitas un comentario para entenderlo, prueba a renombrarlo.'
    ],
    sources: [
      cite('fluent2', 'Cap. 6 «Object References, Mutability, and Recycling», «Variables Are Not Boxes»', 232, 'La imagen de las etiquetas frente a las cajas.'),
      cite('cleancode', 'Cap. 2 «Meaningful Names», «Use Intention-Revealing Names»', 49, 'Nombres que revelan la intención y distinciones con sentido.'),
      cite('lpthw5', 'Ejercicio 4 «Variables and Names»', 37, 'Practica nombrando cada cálculo intermedio.')
    ],
    question: 'Después de x = 5 y y = x, si haces x = 8, ¿cuánto vale y? Explícalo con la idea de etiquetas.',
    search: 'variables names assignment values', temas: ['python']
  },
  operadores: {
    ideas: [
      'En Python, / siempre devuelve un decimal; // redondea hacia abajo (hacia menos infinito, no hacia cero).',
      '% da el resto coherente con //: por eso -7 // 2 es -4 y -7 % 2 es 1.',
      'Las comparaciones producen True o False; == compara valores y is compara si es el mismo objeto.'
    ],
    sources: [
      cite('distilled', 'Cap. 1, §1.4 «Arithmetic Operators»', 20, 'La división entera y su comportamiento con negativos.'),
      cite('distilled', 'Cap. 2, §2.3 «Standard Operators» y §2.5 «Object Comparison»', 54, 'La tabla de operadores y la diferencia entre igualdad e identidad.'),
      cite('lpthw5', 'Ejercicio 37 «Symbol Review»', 173, 'Repasa todos los operadores con un ejemplo propio de cada uno.')
    ],
    question: '¿Por qué -7 // 2 da -4 y no -3? Compruébalo en el taller y relaciónalo con el resultado de -7 % 2.',
    search: 'floor division modulo operators comparison', temas: ['python']
  },
  condicionales: {
    ideas: [
      'En una cadena if / elif / else solo se ejecuta la primera rama verdadera; varios if separados se evalúan todos.',
      'Python trata como falsos los valores «vacíos» (0, "", [], None): if lista: pregunta si la lista tiene elementos.',
      'Ordena las condiciones de la más específica a la más general para que ninguna rama quede inalcanzable.'
    ],
    sources: [
      cite('distilled', 'Cap. 3 «Program Structure and Control Flow», §3.2 «Conditional Execution»', 74, 'La forma general de if, elif y else.', {printed: false}),
      cite('lpthw5', 'Ejercicios 31 «Else and If» y 32 «Making Decisions»', 147, 'Traza a mano qué rama se ejecuta al cambiar los números.'),
      cite('fluent2', 'Cap. 1 «The Python Data Model», «Boolean Value of a Custom Type»', 43, 'Cómo decide Python si un valor es verdadero o falso.')
    ],
    question: 'Si cambias una cadena de if / elif por varios if separados, ¿qué entradas cambian de resultado? Busca un ejemplo.',
    search: 'if elif else conditional execution boolean', temas: ['python']
  },
  'js-valores': {
    ideas: [
      'const impide volver a asignar el nombre, no congela el valor: un objeto declarado con const puede cambiar por dentro.',
      'Usa let solo cuando el valor deba cambiar; empezar con const hace visible qué datos son variables de verdad.',
      'Un valor repetido en varios sitios es conocimiento duplicado: dale un nombre una sola vez.'
    ],
    sources: [
      cite('cleancode', 'Cap. 2 «Meaningful Names», «Use Searchable Names»', 53, 'Por qué una constante con nombre es mejor que un número suelto.'),
      cite('pragmatic2', 'Tema 9 «DRY—The Evils of Duplication»', 51, 'DRY trata de duplicar conocimiento y reglas de negocio.')
    ],
    question: 'Si declaras const lista = [1] y luego haces lista.push(2), ¿es un error? ¿Y lista = [3]? ¿Por qué?',
    search: 'meaningful names constants searchable names', temas: ['clean-code']
  },
  'js-decisiones': {
    ideas: [
      '=== compara valor y tipo sin conversiones; == convierte antes de comparar y por eso da sorpresas como 0 == "".',
      'En JavaScript son falsos 0, "", null, undefined, NaN y false; un arreglo vacío [] es verdadero (al revés que en Python).',
      'Las comparaciones devuelven un booleano que puedes guardar en una variable con nombre para leer mejor la condición.'
    ],
    sources: [
      cite('fluent2', 'Cap. 1 · «Boolean Value of a Custom Type»', 43, 'Compara la regla de verdad de Python con la de JavaScript.'),
      cite('liang11', 'Cap. 3 «Selections», §3.2 «boolean Data Type»', 100, 'Compara cómo se representan las condiciones booleanas.')
    ],
    question: '¿Qué imprime if ([]) { console.log("sí") } en JavaScript? ¿Y if []: print("sí") en Python? Explica la diferencia.',
    search: 'boolean comparison truthy falsy selection', temas: []
  },
  'js-bucles': {
    ideas: [
      'for...of recorre los valores de un arreglo; el for clásico con índice solo hace falta cuando necesitas la posición.',
      'El patrón acumulador (empezar en un valor neutro y actualizarlo en cada vuelta) resuelve sumas, máximos y conteos.',
      'Cuando el bucle solo filtra y transforma, map y filter dicen lo mismo con menos piezas que vigilar.'
    ],
    sources: [
      cite('refactoring2', 'Cap. 8 · «Replace Loop with Pipeline»', 260, 'El mismo cálculo como bucle y como cadena de operaciones en JavaScript.'),
      cite('lpthw5', 'Ejercicio 33 «Loops and Lists»', 155, 'Compara el for de Python con for...of.')
    ],
    question: '¿Con qué valor inicial empezarías un acumulador para encontrar el mínimo de una lista? ¿Qué pasa si la lista está vacía?',
    search: 'loop pipeline filter map collection', temas: []
  },
  'js-funciones': {
    ideas: [
      'Una función recibe datos por parámetros y entrega el resultado con return; si no hay return, devuelve undefined.',
      'Una función que hace una sola cosa se prueba, se nombra y se reutiliza con facilidad.',
      'Las funciones flecha (=>) son una forma breve de escribir funciones pequeñas, sobre todo como argumento de otras.'
    ],
    sources: [
      cite('cleancode', 'Cap. 3 «Functions», «Do One Thing»', 66, 'Cómo reconocer cuándo una función hace demasiado.'),
      cite('pragmatic2', 'Tema 9 «DRY—The Evils of Duplication»', 51, 'Extraer una función evita repetir la misma lógica.')
    ],
    question: '¿Qué devuelve una función que solo hace console.log(...) y no tiene return? Compruébalo guardando su resultado en una variable.',
    search: 'functions do one thing arguments return', temas: ['clean-code']
  },
  'sql-consultas': {
    ideas: [
      'SELECT elige columnas, FROM elige la tabla y WHERE filtra filas: piensa en ese orden al leer una consulta.',
      'NULL significa «desconocido», no «vacío»: por eso se pregunta con IS NULL y nunca con = NULL.',
      'Pide solo las columnas que necesitas; SELECT * es útil para explorar, no para un informe.'
    ],
    sources: [
      cite('sqlcook2', 'Cap. 1 · «Finding Null Values»', 34, 'Localiza el filtro que recupera filas sin valor en una columna.'),
      cite('dbmortals', 'Cap. 3 · «Null»', 90, 'Por qué Null representa un valor desconocido.'),
      cite('highmysql4', 'Cap. 8 · «Fetching all columns»', 215, 'El coste de pedir más columnas de las necesarias.')
    ],
    question: 'Si una fila tiene ciudad NULL, ¿aparece en WHERE ciudad <> \'Lima\'? Pruébalo y explica el resultado.',
    search: 'retrieving rows where null values select', temas: ['Databases']
  },
  'sql-orden': {
    ideas: [
      'Sin ORDER BY, el orden de las filas no está garantizado aunque parezca estable.',
      'Puedes ordenar por varias columnas: la segunda solo decide cuando la primera empata.',
      'LIMIT recorta el resultado después de ordenar: ORDER BY y LIMIT juntos responden «los 3 mejores».'
    ],
    sources: [
      cite('sqlcook2', 'Cap. 2 «Sorting Query Results»', 38, 'Ordenar por varias columnas y por expresiones.', {printed: false}),
      cite('mysqlcook3', 'Cap. 7 · «Using ORDER BY to Sort Query Results»', 262, 'ORDER BY ascendente y descendente con ejemplos.', {printed: false})
    ],
    question: '¿Qué devuelve ORDER BY precio DESC, nombre ASC cuando dos productos cuestan lo mismo?',
    search: 'order by sorting query results', temas: ['Databases']
  },
  'sql-resumen': {
    ideas: [
      'COUNT, SUM, AVG, MIN y MAX convierten muchas filas en un solo valor por grupo.',
      'GROUP BY forma los grupos; cada columna del SELECT debe estar agrupada o dentro de una función de resumen.',
      'WHERE filtra filas antes de agrupar y HAVING filtra grupos después.'
    ],
    sources: [
      cite('mysqlcook3', 'Cap. 8 · «Using Counts to Determine Whether Values Are Unique»', 319, 'GROUP BY con HAVING COUNT(*) para encontrar valores repetidos.'),
      cite('sqlcook2', 'Cap. 7 · «Counting Rows in a Table»', 198, 'Compara contar todas las filas con contar filas por grupo.')
    ],
    question: '¿En qué se diferencia WHERE precio > 10 de HAVING AVG(precio) > 10? Escribe una consulta para cada caso.',
    search: 'group by having count summaries', temas: ['Databases']
  },
  'sql-uniones': {
    ideas: [
      'Una clave foránea guarda en una tabla el identificador de una fila de otra: así se relacionan sin repetir datos.',
      'INNER JOIN conserva solo las filas que tienen pareja; LEFT JOIN conserva todas las de la izquierda y rellena con NULL.',
      'Para encontrar lo que «no tiene pareja», combina LEFT JOIN con WHERE ... IS NULL.'
    ],
    sources: [
      cite('dbmortals', 'Cap. 3 «Terminology», claves primarias y foráneas', 103, 'De dónde viene el nombre de clave foránea.'),
      cite('mysqlcook3', 'Cap. 14 · «Finding Mismatches Between Tables»', 513, 'Cómo conservar filas sin pareja con LEFT JOIN.'),
      cite('dbsolutions', 'Cap. 5 «Translating User Needs into Data Models»', 153, 'Cómo representar relaciones entre entidades al diseñar.')
    ],
    question: '¿Qué clientes aparecen con INNER JOIN pedidos y desaparecen con LEFT JOIN … WHERE pedidos.id IS NULL? Explica por qué.',
    search: 'join foreign key primary key tables', temas: ['Databases']
  },
  'ciclo-while': {
    ideas: [
      'Un while necesita tres piezas: un valor inicial, una condición y una línea dentro del bloque que acerque la condición a False.',
      'Si no sabes cuántas vueltas habrá (leer hasta un 0, ahorrar hasta una meta), while expresa mejor la idea que for.',
      'Para encontrar un ciclo infinito, anota en una tabla el valor de la condición al empezar cada vuelta.'
    ],
    sources: [
      cite('lpthw5', 'Ejercicio 34 «While Loops»', 159, 'Sus reglas para evitar ciclos que nunca terminan.'),
      cite('distilled', 'Cap. 3, §3.3 «Loops and Iteration»', 75, 'La forma general de while y el uso de break y continue.'),
      cite('pa04', '«Ciclos (Bucles o Loops)» → «Ciclo mientras (while)»', 12, 'Ejemplos en español de contadores y de salida anticipada de un ciclo.')
    ],
    question: '¿Qué valor debe tener la variable de control para que el bloque no se ejecute ni una vez? Pruébalo en el ejemplo.',
    search: 'while ciclo condición loop iteration', temas: ['python']
  },
  'ciclo-for': {
    ideas: [
      'for pide los elementos uno a uno a la colección: no necesitas índices ni una condición de parada.',
      'Un acumulador se crea antes del ciclo, se actualiza dentro y se usa después; si lo creas dentro, se reinicia en cada vuelta.',
      'range(inicio, fin, paso) nunca incluye fin: range(1, 6) produce cinco números.'
    ],
    sources: [
      cite('lpthw5', 'Ejercicio 33 «Loops and Lists»', 155, 'Construye y recorre listas con for y range.'),
      cite('distilled', 'Cap. 1, §1.12 «Iteration and Looping»', 36, 'El recorrido de listas, textos y rangos en pocas líneas.'),
      cite('pa04', '«Ciclo hasta (for)» y «La función range()»', 13, 'range con uno, dos y tres argumentos, con ejemplos en español.')
    ],
    question: '¿Qué cambia en la salida si mueves print(total) dentro del bloque del for? Predícelo antes de probarlo.',
    search: 'for range iteración recorrido loop', temas: ['python']
  },
  funciones: {
    ideas: [
      'Los parámetros son nombres locales que se llenan con los argumentos en cada llamada; fuera de la función no existen.',
      'return entrega un valor y termina la llamada; print solo lo muestra. Si no hay return, la función devuelve None.',
      'Una función pequeña con un nombre claro se puede probar por separado: dale datos y compara lo que devuelve.'
    ],
    sources: [
      cite('lpthw5', 'Ejercicio 21 «Functions Can Return Something»', 97, 'Cómo usar el valor devuelto dentro de otra expresión.'),
      cite('distilled', 'Cap. 5, §5.1 «Function Definitions»', 116, 'Parámetros, argumentos por posición y valores por defecto.', {printed: false}),
      cite('distilled', 'Cap. 5, §5.10 «Return Values»', 124, 'Devolver varios valores y qué ocurre si no hay return.'),
      cite('pa05', '«Funciones» → «Retorno de Valores»', 7, 'Funciones con y sin parámetros y con y sin retorno, en español.')
    ],
    question: 'Si una función imprime su resultado en lugar de devolverlo, ¿qué no puedes hacer con ese resultado? Pon un ejemplo.',
    search: 'funciones parámetros return retorno function', temas: ['python']
  },
  listas: {
    ideas: [
      'El índice de un elemento es su distancia al principio: por eso el primero es 0 y el último es len(lista) − 1.',
      'append y pop modifican la lista que ya existe; si dos nombres apuntan a ella, ambos ven el cambio.',
      'Una lista con append y pop() funciona como una pila: el último elemento que entra es el primero que sale.'
    ],
    sources: [
      cite('lpthw5', 'Ejercicio 42 «Doing Things to Lists»', 215, 'append, pop y otras operaciones paso a paso.'),
      cite('distilled', 'Cap. 1, §1.8 «Lists»', 28, 'Índices, cortes y listas que se modifican.'),
      cite('pa06', '«Listas» → «Operaciones Básicas con Listas»', 8, 'Recorrido, métodos y particionado con ejemplos en español.'),
      cite('eda1pilas', '«Pilas (Stacks)» → «Funcionamiento de una Pila»', 7, 'push y pop con una lista: base del reto «Deshacer con una pila».')
    ],
    question: 'Después de a = [1, 2] y b = a, haces b.append(3). ¿Qué contiene a? Explícalo con la idea de mutabilidad.',
    search: 'listas índices append pop lista list', temas: ['python']
  },
  'terminal-rutas': {
    ideas: [
      'La carpeta desde la que ejecutas Python es el punto de partida de una ruta relativa.',
      'Un nombre con espacios sigue siendo un argumento si lo encierras entre comillas en la terminal.',
      'Puedes practicar con PurePosixPath y rutas de ejemplo sin crear archivos.'
    ],
    sources: [
      cite('lpthw5', 'Ejercicio 0 «Gearing Up»', 24, 'Identifica el papel de la terminal al preparar la primera ejecución.'),
      cite('distilled', 'Cap. 1 · «Running Python»', 16, 'Distingue el comando para ejecutar un archivo de la sesión interactiva.')
    ],
    question: '¿Cómo cambia el comando relativo si pasas de la carpeta aula a su subcarpeta scripts?',
    search: 'terminal python script directory', temas: ['python']
  },
  'git-historial': {
    ideas: [
      'Git registra la versión preparada. Inspecciónala con git diff --staged.',
      'Un archivo puede tener una versión preparada y otra edición adicional en el directorio de trabajo.',
      'Un mensaje breve que describe el cambio ayuda a encontrarlo después en git log --oneline.'
    ],
    sources: [
      cite('progit', 'Cap. 2 · «Recording Changes to the Repository»', 34, 'Sigue la transición de archivo editado a cambio preparado y registrado.'),
      cite('progit', 'Cap. 2 · «Viewing the Commit History»', 46, 'Identifica fecha, autor y mensaje en el historial local.')
    ],
    question: '¿Qué verías en git diff y en git diff --staged tras preparar una versión y volver a editarla?',
    search: 'git staging commit history', temas: ['tools']
  },
  cadenas: {
    ideas: [
      'Un corte usa un intervalo que comienza en el índice inicial y termina antes del índice final.',
      'La longitud de un corte puede ser menor de lo pedido cuando la cadena es corta.',
      'Una cadena que se limpia o cambia de mayúsculas produce un nuevo valor.'
    ],
    sources: [
      cite('distilled', 'Cap. 1 · «Text Strings»', 24, 'Identifica las comillas que delimitan un valor de texto.'),
      cite('pa06', '«Slicing ( particionado)»', 5, 'Compara los límites de corte con los de otras secuencias.')
    ],
    question: '¿Qué cambia si aplicas el corte [:3] antes de strip() a una etiqueta con espacios iniciales?',
    search: 'string slices strip unicode texto', temas: ['python']
  },
  tuplas: {
    ideas: [
      'Cada posición de una tupla puede representar un dato diferente, como sector y fila.',
      'Al desempaquetar, los nombres a la izquierda reciben los valores por posición.',
      'Si necesitas modificar un dato del registro, puedes construir una tupla nueva.'
    ],
    sources: [
      cite('fluent2', 'Cap. 2 · «Tuples as Records»', 60, 'Identifica el significado de cada posición y el valor de los nombres al desempaquetar.'),
      cite('pa06', '«Tuplas»', 3, 'Contrasta el acceso por posición con la modificación de un registro.')
    ],
    question: '¿Cómo nombrarías las variables que reciben una tupla con el mínimo, el máximo y el total de lecturas?',
    search: 'tuplas desempaquetado tuple sequences', temas: ['python']
  },
  diccionarios: {
    ideas: [
      'La clave responde de quién hablas y su valor responde qué sabes de ese elemento.',
      'Actualizar una clave no cambia el valor de las demás.',
      'Si una ausencia tiene un significado claro, elige un valor alternativo explícito.'
    ],
    sources: [
      cite('distilled', 'Cap. 1 · «Dictionaries»', 34, 'Observa el acceso a valores usando nombres como claves.'),
      cite('pa07', '«Métodos para trabajar con Diccionarios»', 4, 'Compara get con accesos y cambios directos.')
    ],
    question: '¿Qué perderías si usaras un conjunto para guardar los resultados de un conteo por zona?',
    search: 'diccionarios get dictionary keys', temas: ['python']
  },
  conjuntos: {
    ideas: [
      'Un conjunto responde si un valor está presente aunque se haya leído varias veces.',
      'La intersección conserva lo compartido y la diferencia lo que queda solo en el primer conjunto.',
      'Usa set() para crear un conjunto vacío. Las llaves vacías crean un diccionario.'
    ],
    sources: [
      cite('distilled', 'Cap. 1 · «Sets»', 32, 'Comienza por la pertenencia y la eliminación de repeticiones.'),
      cite('fluent2', 'Cap. 3 · «Set Theory»', 133, 'Relaciona la pertenencia con las operaciones entre conjuntos.')
    ],
    question: 'Si a contiene {rojo, azul} y b contiene {azul}, ¿por qué a - b y b - a dan resultados diferentes?',
    search: 'sets intersection membership conjuntos', temas: ['python']
  },
  'pilas-colas': {
    ideas: [
      'Para deshacer una acción conviene recuperar lo más reciente.',
      'Para atender solicitudes por llegada conviene recuperar primero la más antigua.',
      'Decide qué debe pasar al pedir una salida de una estructura vacía.'
    ],
    sources: [
      cite('eda1pilas', '«Funcionamiento de una Pila»', 7, 'Sigue qué pasa al añadir y retirar por el mismo extremo.'),
      cite('eda1pilas', '«Funcionamiento de una Cola»', 15, 'Compara el extremo de entrada con el de atención.')
    ],
    question: 'Si entran A, B y C y luego hay dos salidas, ¿qué queda en una pila y qué queda en una cola?',
    search: 'pilas colas dequeue stack queue', temas: ['python', 'algoritmos']
  },
  busqueda: {
    ideas: [
      'La búsqueda lineal puede ser la decisión correcta si los datos llegan desordenados.',
      'En la búsqueda binaria, el orden permite eliminar posiciones sin compararlas todas.',
      'Cada cambio de cota debe excluir el centro ya probado para que el intervalo se reduzca.'
    ],
    sources: [
      cite('pa09', '«Búsqueda Secuencial»', 10, 'Sigue cómo se visita cada posición y cuándo se detiene el recorrido.'),
      cite('pa09', '«Búsqueda Binaria»', 11, 'Sigue las cotas y el índice central después de cada comparación.')
    ],
    question: '¿Cómo demostrarías que la búsqueda binaria termina aun cuando el valor buscado esté ausente?',
    search: 'búsqueda binaria búsqueda secuencial', temas: ['algoritmos', 'python']
  },
  ordenamiento: {
    ideas: [
      'Separar el criterio de orden del dato completo permite ordenar registros por cualquier campo.',
      'El orden estable conserva la llegada cuando la clave de dos elementos coincide.',
      'Compara la lista original y el resultado si necesitas conservar ambos órdenes.'
    ],
    sources: [
      cite('fluent2', 'Cap. 2 · «list.sort Versus the sorted Built-In»', 86, 'Separa la copia ordenada de la modificación en el lugar.'),
      cite('pa09', '«Ordenamiento por Selección»', 6, 'Observa cómo un algoritmo de ordenamiento coloca el siguiente valor.')
    ],
    question: '¿Qué clave elegirías para ordenar por duración y conservar el orden de llegada en los empates?',
    search: 'sorting key stable ordenamiento', temas: ['python', 'algoritmos']
  }
  });
})();
if (typeof window !== 'undefined') {
  window.RoadmapApp = window.RoadmapApp || {};
  window.RoadmapApp.lessonDepth = lessonDepth;
}
if (typeof module !== 'undefined' && module.exports) module.exports = lessonDepth;
