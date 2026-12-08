/* «Profundiza con tus libros»: ideas redactadas para la academia (no copiadas) y citas exactas de
   la colección personal (libro, capítulo o apartado y página del PDF), elegidas con el índice local.
   Aquí no hay texto de los libros: solo referencias para ir a leer y una pregunta para pensar.
   `search` y `temas` alimentan la búsqueda opcional en el índice privado (/api/library/search). */
const lessonDepth = Object.freeze({
  entorno: {
    ideas: [
      'El intérprete lee tu archivo de arriba abajo y ejecuta cada línea en orden; si una falla, las siguientes no llegan a ejecutarse.',
      'El modo interactivo sirve para probar una idea suelta; el archivo .py es lo que se guarda, se repite y se comparte.',
      'El mensaje de error indica el archivo y la línea: es la primera pista, no un castigo.'
    ],
    sources: [
      {title: 'Python Distilled', author: 'David M. Beazley', where: 'Cap. 1 «Python Basics», §1.1 «Running Python»', page: 16, focus: 'Compara el intérprete interactivo con la ejecución de un archivo.'},
      {title: 'Learn Python the Hard Way', author: 'Zed A. Shaw', where: 'Ejercicio 0 «The Setup»', page: 23, focus: 'Sigue la preparación del editor y la terminal en tu sistema.'}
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
      {title: 'Fluent Python', author: 'Luciano Ramalho', where: 'Cap. 6 «Object References, Mutability, and Recycling»', page: 233, focus: 'La imagen de las etiquetas frente a las cajas.'},
      {title: 'Clean Code', author: 'Robert C. Martin', where: 'Cap. 2 «Meaningful Names», «Use Intention-Revealing Names»', page: 49, focus: 'Nombres que revelan la intención y distinciones con sentido.'},
      {title: 'Learn Python the Hard Way', author: 'Zed A. Shaw', where: 'Ejercicio 4 «Variables and Names»', page: 44, focus: 'Practica nombrando cada cálculo intermedio.'}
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
      {title: 'Python Distilled', author: 'David M. Beazley', where: 'Cap. 1, §1.4 «Arithmetic Operators»', page: 20, focus: 'La división entera y su comportamiento con negativos.'},
      {title: 'Python Distilled', author: 'David M. Beazley', where: 'Cap. 2 «Operators, Expressions, and Data Manipulation», §2.3 y §2.5', page: 55, focus: 'La tabla de operadores y la diferencia entre igualdad e identidad.'},
      {title: 'Learn Python the Hard Way', author: 'Zed A. Shaw', where: 'Ejercicio 37 «Symbol Review»', page: 176, focus: 'Repasa todos los operadores con un ejemplo propio de cada uno.'}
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
      {title: 'Python Distilled', author: 'David M. Beazley', where: 'Cap. 3 «Program Structure and Control Flow», §3.2 «Conditional Execution»', page: 74, focus: 'La forma general de if, elif y else.'},
      {title: 'Learn Python the Hard Way', author: 'Zed A. Shaw', where: 'Ejercicios 30 «Else and If» y 31 «Making Decisions»', page: 120, focus: 'Traza a mano qué rama se ejecuta al cambiar los números.'},
      {title: 'Fluent Python', author: 'Luciano Ramalho', where: 'Cap. 1 «The Python Data Model»', page: 43, focus: 'Cómo decide Python si un valor es verdadero o falso.'}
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
  }
});
if (typeof window !== 'undefined') {
  window.RoadmapApp = window.RoadmapApp || {};
  window.RoadmapApp.lessonDepth = lessonDepth;
}
if (typeof module !== 'undefined' && module.exports) module.exports = lessonDepth;
