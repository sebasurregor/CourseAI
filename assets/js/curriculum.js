/* Material original. Las referencias identifican obras del catálogo histórico. */
const curriculum = (() => {
  const topics = [
    {
      id: 'variables', title: 'Variables y tipos de datos', short: 'Variables y tipos', symbol: 'x',
      objective: 'Distingue un número de su representación como texto y sigue una reasignación.',
      concept: 'Python evalúa la expresión de la derecha y asocia el resultado al nombre de la izquierda. El tipo determina qué puedes hacer con el valor: 7 es un entero (int), "007" es texto (str), 2.5 es un decimal de punto flotante (float) y True es un valor lógico (bool).',
      diagram: ['etiqueta', '"007"', 'str'], alternate: ['cantidad', '7', 'int'],
      diagramText: 'El identificador de una pieza conserva los ceros iniciales.',
      alternateText: 'La cantidad es un entero que puedes sumar.',
      code: 'etiqueta = "007"\ncantidad = 7\ncopia = cantidad\ncantidad = cantidad + 1\nprint(etiqueta, copia, cantidad)',
      output: '007 7 8', explanation: 'copia sigue asociada a 7 después de reasignar cantidad. print separa los tres valores con espacios.',
      book: 'Think Python', chapter:'https://allendowney.github.io/ThinkPython/chap02.html', reading: 'Capítulo 2, Variables and Statements. Reconstruye el ejemplo cambiando el valor inicial.',
      question: 'Una taquilla tiene el identificador 0042. ¿Qué valor permite imprimirlo sin perder sus ceros?',
      options: ['42', '"0042"', '42.0'], answer: 1, why: 'Una cadena conserva los cuatro caracteres del identificador, incluidos ambos ceros.',
      practice: 'Predice la salida exacta antes de comprobarla.', practiceCode: 'turno = 4\ncopia = turno\nturno = 9\nprint(copia, turno)', expected: '4 9',
      practiceWhy: 'La segunda asignación de turno deja intacto el valor de copia.',
      challenge: 'ficha', takeaway: 'Escoge un tipo según lo que significa el dato. Sigue cada asignación en orden para predecir el resultado.'
    },
    {
      id: 'operadores', title: 'Operadores', short: 'Operadores', symbol: '÷',
      objective: 'Elige operaciones para repartir unidades, calcular sobrantes y agrupar expresiones.',
      concept: 'La división entera // cuenta grupos completos y el resto % cuenta lo que sobra. Con un divisor positivo, el resto está entre cero y el divisor menos uno. Python calcula multiplicaciones y divisiones antes de las sumas.',
      diagram: ['17 fichas', '// 5', '3 grupos'], alternate: ['17 fichas', '% 5', '2 sueltas'],
      diagramText: 'Tres grupos de cinco consumen quince de las diecisiete fichas.',
      alternateText: 'Tras formar los tres grupos quedan dos fichas.',
      code: 'fichas = 17\ntamano = 5\ngrupos = fichas // tamano\nsueltas = fichas % tamano\nprint(grupos, sueltas)',
      output: '3 2', explanation: 'Puedes comprobar el reparto reconstruyendo el total con grupos * tamano + sueltas.',
      book: 'Python Crash Course', reading: 'Localiza las operaciones con números en el índice. Compara división, división entera y resto con tus propios valores.',
      question: 'Una mesa admite 6 cuadernos. Si tienes 20, ¿qué expresión obtiene los que quedan fuera de los grupos completos?',
      options: ['20 / 6', '20 // 6', '20 % 6'], answer: 2, why: 'El resto vale 2. Los otros 18 cuadernos llenan tres grupos completos.',
      practice: 'Calcula las dos expresiones respetando los paréntesis.', practiceCode: 'print(2 + 3 * 4, (2 + 3) * 4)', expected: '14 20',
      practiceWhy: 'En la primera expresión se multiplica antes de sumar. En la segunda se suma primero.',
      challenge: 'reparto', takeaway: 'Expresa el reparto como total = grupos × tamaño + resto. Usa paréntesis cuando el orden cambie el resultado.'
    },
    {
      id: 'condicionales', title: 'Condicionales', short: 'Condicionales', symbol: '⑂',
      objective: 'Selecciona una rama y comprueba qué ocurre exactamente en sus límites.',
      concept: 'if comprueba una condición. Si es falsa, Python prueba los elif en orden y usa else cuando ninguna condición anterior se cumple. En una misma cadena solo se ejecuta la primera rama verdadera.',
      diagram: ['saldo = 4', 'saldo ≥ 5', 'esperar'], alternate: ['saldo = 5', 'saldo ≥ 5', 'entrar'],
      diagramText: 'Cuatro está por debajo del umbral y lleva a la rama alternativa.',
      alternateText: 'Cinco alcanza el umbral porque la comparación incluye la igualdad.',
      code: 'saldo = 5\nif saldo >= 5:\n    aviso = "entrar"\nelse:\n    aviso = "esperar"\nprint(aviso)',
      output: 'entrar', explanation: 'Con saldo igual a cinco se cumple >=. Cambiarlo por > enviaría ese mismo valor a la otra rama.',
      book: 'Think Python', chapter:'https://allendowney.github.io/ThinkPython/chap05.html', reading: 'Capítulo 5, Conditionals and Recursion. Traza el camino de un valor justo en el límite.',
      question: 'Una sala admite como máximo 12 personas. Hay 11 dentro y llega una. ¿Qué condición comprueba si cabe?',
      options: ['dentro + 1 <= 12', 'dentro + 1 < 12', 'dentro == 12'], answer: 0, why: 'Con 11 personas, el nuevo total es exactamente 12. El límite está incluido.',
      practice: 'Escribe la palabra que aparecerá al ejecutar este ejemplo.', practiceCode: 'puntos = 10\nif puntos > 10:\n    print("alto")\nelif puntos == 10:\n    print("justo")\nelse:\n    print("bajo")', expected: 'justo',
      practiceWhy: 'La primera comparación es falsa y la igualdad de la segunda rama es verdadera.',
      challenge: 'anden', takeaway: 'Prueba un valor inferior al umbral, uno igual y uno superior. El orden de las ramas forma parte de la solución.'
    },
    {id:'entorno',title:'Tu primer programa',short:'Preparar el entorno',symbol:'›_',
     objective:'Crea un archivo .py, ejecútalo y reconoce su salida.',
     concept:'Guarda un archivo llamado taller.py. En una terminal situada en esa carpeta, escribe python taller.py (en Windows también puedes usar py taller.py). print muestra un mensaje en la salida estándar.',
     diagram:['taller.py','Python','Hola'],alternate:['terminal','python taller.py','Hola'],
     diagramText:'El intérprete lee el archivo y escribe la salida.',alternateText:'La terminal permite lanzar el archivo desde su carpeta.',
     code:'print("Hola")',output:'Hola',explanation:'Las comillas delimitan el texto. Python imprime los caracteres que hay dentro.',
     book:'Python Crash Course',reading:'Consulta la introducción al entorno y ejecuta un archivo propio.',
     question:'Guardaste tu archivo en la carpeta taller. ¿Desde dónde puedes ejecutar python saludo.py usando solo ese nombre?',
     options:['Desde la carpeta taller','Desde cualquier carpeta vacía','Desde la salida del programa'],answer:0,why:'La ruta relativa se resuelve desde la carpeta de trabajo.',
     practice:'Lee las dos instrucciones en orden.',practiceCode:'print("uno")\nprint("dos")',expected:'uno\ndos',practiceWhy:'Cada print termina con un salto de línea.',
     challenge:'insignia',takeaway:'Guarda el código, ejecútalo desde su carpeta y distingue el archivo de su salida.'}
  ];
  const diagnostic = typeof module !== 'undefined' && module.exports ? require('./diagnostic-bank.js') : diagnosticBank;
  return { topics, diagnostic };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = curriculum;
