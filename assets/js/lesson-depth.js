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
    pa04: {title: 'Pensamiento Algorítmico · Módulo 04: Estructuras de control de flujo', author: 'Carlos Alberto Álvarez Henao (EAFIT)', edition: 'versión 2024/01',
      id: 'sha256:077aa20c1af6', unit: 'sección', license: 'Texto CC BY · código MIT'},
    pa05: {title: 'Pensamiento Algorítmico · Módulo 05: Funciones y Módulos', author: 'Carlos Alberto Álvarez Henao (EAFIT)', edition: 'versión 2024/01',
      id: 'sha256:f8ff9a9abfaf', unit: 'sección', license: 'Texto CC BY · código MIT'},
    pa06: {title: 'Pensamiento Algorítmico · Módulo 06: Tuplas y Listas', author: 'Carlos Alberto Álvarez Henao (EAFIT)', edition: 'versión 2024/01',
      id: 'sha256:102d0ad547ef', unit: 'sección', license: 'Texto CC BY · código MIT'},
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
  return Object.freeze({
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
      {title: 'Clean Code', author: 'Robert C. Martin', where: 'Cap. 2 «Meaningful Names», «Use Searchable Names»', page: 53, focus: 'Por qué una constante con nombre es mejor que un número suelto.'},
      {title: 'The Pragmatic Programmer (20.º aniversario)', author: 'David Thomas y Andrew Hunt', where: 'Tema 9 «DRY—The Evils of Duplication»', page: 51, focus: 'DRY trata de duplicar conocimiento, no solo texto.'}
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
      {title: 'Fluent Python', author: 'Luciano Ramalho', where: 'Cap. 1 «The Python Data Model»', page: 43, focus: 'Compara la regla de verdad de Python con la de JavaScript.'},
      {title: 'Introduction to Java Programming and Data Structures (11.ª ed.)', author: 'Y. Daniel Liang', where: 'Cap. 3 «Selections», §3.2 «boolean Data Type»', page: 100, focus: 'Selección con booleanos: el concepto es común a los lenguajes.'}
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
      {title: 'Refactoring (2.ª ed.)', author: 'Martin Fowler', where: 'Cap. 8, «Replace Loop with Pipeline»', page: 260, focus: 'El mismo cálculo escrito como bucle y como cadena de operaciones (ejemplos en JavaScript).'},
      {title: 'Learn Python the Hard Way', author: 'Zed A. Shaw', where: 'Ejercicio 32 «Loops and Lists»', page: 125, focus: 'Compara el for de Python con for...of.'}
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
      {title: 'Clean Code', author: 'Robert C. Martin', where: 'Cap. 3 «Functions», «Do One Thing»', page: 66, focus: 'Cómo reconocer cuándo una función hace demasiado.'},
      {title: 'The Pragmatic Programmer (20.º aniversario)', author: 'David Thomas y Andrew Hunt', where: 'Tema 9 «DRY—The Evils of Duplication»', page: 51, focus: 'Extraer una función evita repetir la misma lógica.'}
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
      {title: 'SQL Cookbook (2.ª ed.)', author: 'Anthony Molinaro y Robert de Graaf', where: 'Cap. 1 «Retrieving Records», recetas 1.1 a 1.3 y 1.11', page: 24, focus: 'Filas, columnas, varias condiciones y valores nulos.'},
      {title: 'Database Design for Mere Mortals', author: 'Michael J. Hernandez', where: 'Apéndice A, respuestas sobre Null', page: 562, focus: 'Por qué Null representa un valor desconocido.'},
      {title: 'High Performance MySQL (4.ª ed.)', author: 'Silvia Botros y Jeremy Tinley', where: 'Cap. 8, «Slow Query Basics: Optimize Data Access»', page: 215, focus: 'El coste de pedir más columnas de las necesarias.'}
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
      {title: 'SQL Cookbook (2.ª ed.)', author: 'Anthony Molinaro y Robert de Graaf', where: 'Cap. 2 «Sorting Query Results»', page: 38, focus: 'Ordenar por varias columnas y por expresiones.'},
      {title: 'MySQL Cookbook', author: 'Paul DuBois', where: 'Cap. 7 «Sorting Query Results», 7.1', page: 262, focus: 'ORDER BY ascendente y descendente con ejemplos.'}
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
      {title: 'MySQL Cookbook', author: 'Paul DuBois', where: 'Cap. 8 «Generating Summaries», 8.8', page: 319, focus: 'GROUP BY con HAVING COUNT(*) para encontrar valores repetidos.'},
      {title: 'SQL Cookbook (2.ª ed.)', author: 'Anthony Molinaro y Robert de Graaf', where: 'Cap. 4, receta 4.17', page: 111, focus: 'Un HAVING usado para decidir qué grupos cumplen una condición.'}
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
      {title: 'Database Design for Mere Mortals', author: 'Michael J. Hernandez', where: 'Cap. 3 «Terminology», claves primarias y foráneas', page: 103, focus: 'De dónde viene el nombre de clave foránea.'},
      {title: 'MySQL Cookbook', author: 'Paul DuBois', where: 'Cap. 14 «Using Joins and Subqueries», 14.1 y 14.2', page: 508, focus: 'Coincidencias con INNER JOIN y ausencias con OUTER JOIN.'},
      {title: 'Beginning Database Design Solutions', author: 'Rod Stephens', where: 'Cap. 5', page: 177, focus: 'Cómo conectar tablas con claves al diseñar.'}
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
  }
  });
})();
if (typeof window !== 'undefined') {
  window.RoadmapApp = window.RoadmapApp || {};
  window.RoadmapApp.lessonDepth = lessonDepth;
}
if (typeof module !== 'undefined' && module.exports) module.exports = lessonDepth;
