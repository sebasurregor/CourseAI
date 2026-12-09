/* Diagnóstico adaptativo · banco original de 120 preguntas (10 competencias × 12: cuatro de cada
   nivel 1, 2 y 3; 40 aquí y 80 en diagnostic-bank-extra.js) y motor determinista. Las respuestas se guardan en competencyAssessment.answers
   con el contrato v3 (selectedOptionId, isDontKnow, answeredAt). */
const smartDiagnostic = (() => {
  const competencies = [
    {id:'entorno', name:'Entorno y herramientas', self:7, start:{lesson:'entorno'}},
    {id:'variables_tipos', name:'Variables y tipos', self:0, start:{lesson:'variables'}},
    {id:'operadores_expresiones', name:'Operadores y expresiones', self:null, start:{lesson:'operadores'}},
    {id:'condicionales', name:'Condicionales', self:1, start:{lesson:'condicionales'}},
    {id:'ciclos', name:'Ciclos', self:null, start:{lesson:'ciclo-while'}},
    {id:'funciones', name:'Funciones', self:2, start:{lesson:'funciones'}},
    {id:'estructuras_datos', name:'Estructuras de datos', self:3, start:{lesson:'listas'}},
    {id:'algoritmos_logica', name:'Algoritmos y lógica', self:4, start:{phase:2}},
    {id:'depuracion_lectura', name:'Depuración y lectura de errores', self:5, start:{lesson:'excepciones-depuracion'}},
    {id:'poo', name:'Programación orientada a objetos', self:null, start:{phase:4}}
  ];
  /* Afirmaciones de autopercepción que no pertenecen a una competencia evaluada: se responden al final. */
  const closingSelf = [6, 8, 9, 10, 11];
  const reviewLessons = {
    en2:'terminal-rutas', en6:'terminal-rutas', en3:'git-historial', en4:'git-historial', en9:'git-historial', en12:'git-historial',
    ed2:'diccionarios', ed3:'diccionarios', ed7:'diccionarios', ed10:'diccionarios', ed4:'conjuntos',
    ed8:'ordenamiento', ed12:'ordenamiento', al2:'busqueda', al4:'busqueda', al5:'busqueda', al10:'busqueda',
    al7:'tuplas', al9:'cadenas', dp4:'pruebas-limites', dp12:'pruebas-limites'
  };
  function studyTarget(row,state) {
    const answers = answersOf(state);
    const missed = row.asked.find(item=>Object.hasOwn(reviewLessons,item.id) && !isCorrect(item,answers[item.id]));
    return missed ? {lesson:reviewLessons[missed.id]} : row.comp.start;
  }
  const types = {comprehension:'Comprensión', reasoning:'Razonamiento', guided:'Aplicación guiada'};
  const q = (id, comp, level, type, title, options, answer, why, wrong, code) => ({id, comp, level, type, title, options, answer, why, wrong, code});
  const questions = [
    q('en1','entorno',1,'comprehension','¿Qué hace el comando python saludo.py en una terminal?',
      ['Ejecuta el programa guardado en saludo.py','Crea un archivo nuevo llamado saludo.py','Abre saludo.py en un editor de texto'],0,
      'El intérprete lee el archivo y ejecuta sus instrucciones en orden.',
      {1:'Crear archivos se hace desde el editor; el comando python solo ejecuta.',2:'Para editar usas un editor. La terminal con python ejecuta el código.'}),
    q('en2','entorno',2,'reasoning','Ejecutas python app.py y aparece «No such file or directory». ¿Cuál es la causa más probable?',
      ['La terminal está en una carpeta distinta a la del archivo','El código de app.py tiene un error de sintaxis','Python no admite archivos llamados app'],0,
      'La terminal busca app.py en la carpeta actual. Usa cd para moverte a la carpeta del archivo.',
      {1:'Un error de sintaxis aparece como SyntaxError, después de encontrar el archivo.',2:'El nombre es válido; el problema es dónde se busca el archivo.'}),
    q('en3','entorno',2,'comprehension','En Git, ¿qué hace git commit -m "mensaje"?',
      ['Guarda en el historial local los cambios preparados con git add','Envía los cambios a GitHub','Descarga la última versión del repositorio'],0,
      'commit registra una versión en tu historial local. Para enviarla al remoto se usa git push.',
      {1:'Enviar los cambios al repositorio remoto es git push.',2:'Descargar cambios es git pull (o git clone la primera vez).'}),
    q('en4','entorno',3,'guided','Modificaste dos archivos pero solo quieres guardar uno en el próximo commit. ¿Qué secuencia usas?',
      ['git add archivo1 → git commit -m "…"','git commit -m "…" → git add archivo1','git add . → git commit -m "…"'],0,
      'git add prepara exactamente lo que irá en el commit; después commit lo registra.',
      {1:'El commit guarda lo que ya estaba preparado; añadir después no lo incluye.',2:'git add . prepara los dos archivos, no solo uno.'}),

    q('lectura','variables_tipos',1,'comprehension','¿Qué mostrará la última línea?',['3','8','11'],0,
      'reserva recibió el valor 3 antes de que cajas se reasignara.',
      {1:'reserva no sigue a cajas: guardó el valor 3 en ese momento.',2:'No hay ninguna suma, solo asignaciones.'},'cajas = 3\nreserva = cajas\ncajas = 8\nprint(reserva)'),
    q('vt2','variables_tipos',2,'comprehension','La persona escribe 20. ¿Qué ocurre al ejecutar este programa?',
      ['Muestra 21','Se produce un TypeError','Muestra 201'],1,
      'input devuelve texto (str). Sumar texto y un entero produce TypeError. Convierte antes con int(edad).',
      {0:'Sería así solo si edad fuera un entero, pero input devuelve texto.',2:'Para concatenar, ambos valores tendrían que ser texto: "20" + "1".'},'edad = input("Edad: ")\nprint(edad + 1)'),
    q('vt3','variables_tipos',2,'reasoning','¿Qué se imprime?',['14 14','14 7','7 7'],1,
      'y recibió 7. Después x se reasigna a 14 sin cambiar y.',
      {0:'y no se actualiza cuando cambia x.',2:'x sí cambió: ahora vale 14.'},'x = 7\ny = x\nx = x * 2\nprint(x, y)'),
    q('vt4','variables_tipos',3,'guided','Lees un precio con precio = input() y debes aceptar valores como 19.90 para calcular un descuento. ¿Qué conversión usas?',
      ['int(precio)','float(precio)','str(precio)'],1,
      'float admite decimales. int("19.90") produce ValueError.',
      {0:'int("19.90") falla con ValueError porque el texto tiene decimales.',2:'precio ya es texto; seguirías sin poder operar con él.'}),

    q('op1','operadores_expresiones',1,'comprehension','¿Qué se imprime?',['20','14','24'],1,
      'La multiplicación se evalúa antes que la suma: 3 * 4 = 12 y luego 2 + 12.',
      {0:'Eso sería (2 + 3) * 4. Sin paréntesis se multiplica primero.',2:'Ninguna combinación de estos operadores produce 24.'},'print(2 + 3 * 4)'),
    q('repartir','operadores_expresiones',2,'reasoning','Hay 23 piezas y caben 4 por bandeja. ¿Cuántas bandejas completas y piezas sueltas hay?',
      ['6 completas y 1 suelta','5 completas y 3 sueltas','4 completas y 5 sueltas'],1,
      'Cinco bandejas contienen 20 piezas (23 // 4). Las tres restantes (23 % 4) no llenan otra.',
      {0:'Seis bandejas necesitarían 24 piezas y solo hay 23.',2:'Con 5 piezas sueltas todavía cabría otra bandeja de 4.'}),
    q('op3','operadores_expresiones',2,'reasoning','¿Qué expresión es verdadera solo si n está entre 1 y 10, ambos incluidos?',
      ['n >= 1 or n <= 10','n >= 1 and n <= 10','not n > 10'],1,
      'and exige que se cumplan ambas condiciones. También puedes escribir 1 <= n <= 10.',
      {0:'Con or basta una condición: n = 50 cumple n >= 1.',2:'n = -5 cumple not n > 10 y está fuera del rango.'}),
    q('op4','operadores_expresiones',3,'guided','Un año es bisiesto si es divisible por 4 y no por 100, salvo que sea divisible por 400. ¿Qué expresión lo comprueba?',
      ['a % 4 == 0 and (a % 100 != 0 or a % 400 == 0)','a % 4 == 0 or a % 100 != 0','a % 400 == 0 and a % 4 == 0'],0,
      'Combina la regla general (divisible por 4 y no por 100) con la excepción (divisible por 400).',
      {1:'Con or, cualquier año impar como 2023 contaría como bisiesto.',2:'Excluiría 2024, que es bisiesto y no es divisible por 400.'}),

    q('cd1','condicionales',1,'comprehension','¿Qué se imprime?',['calor','fresco','calor y fresco'],1,
      '15 > 20 es falso, así que se ejecuta el bloque else.',
      {0:'La condición 15 > 20 es falsa.',2:'if/else ejecuta solo una de las dos ramas.'},'temp = 15\nif temp > 20:\n    print("calor")\nelse:\n    print("fresco")'),
    q('limite','condicionales',2,'reasoning','Un aviso se activa desde 30 grados, incluido 30. ¿Qué par de enteros prueba el cambio de rama más cercano al límite?',
      ['10 y 20','30 y 31','29 y 30'],2,
      '29 debe quedar fuera y 30 debe entrar. Así detectas si se usó > en lugar de >=.',
      {0:'Ningún valor está junto al límite, así que no distinguen > de >=.',1:'Ambos deberían activar el aviso; falta un valor justo por debajo del límite.'}),
    q('cd3','condicionales',2,'comprehension','¿Qué se imprime?',['A','B','B y C'],1,
      'Python evalúa las condiciones en orden y se detiene en la primera verdadera: 85 >= 80.',
      {0:'85 >= 90 es falso.',2:'Después de una rama verdadera, las demás elif no se evalúan.'},'nota = 85\nif nota >= 90:\n    print("A")\nelif nota >= 80:\n    print("B")\nelif nota >= 70:\n    print("C")'),
    q('cd4','condicionales',3,'guided','Completa la condición para imprimir «Gratis» a menores de 5 años o mayores de 65.',
      ['edad < 5 or edad > 65','edad < 5 and edad > 65','edad > 5 or edad < 65'],0,
      'Ninguna edad cumple ambas condiciones a la vez; basta con una, así que se necesita or.',
      {1:'Ninguna edad es a la vez menor de 5 y mayor de 65: nunca se imprimiría.',2:'Casi cualquier edad cumple alguna de las dos: todos entrarían gratis.'},'if ____:\n    print("Gratis")'),

    q('cl1','ciclos',1,'comprehension','¿Qué se imprime?',['6','10','3'],0,
      'range(1, 4) produce 1, 2 y 3. Su suma es 6.',
      {1:'range(1, 4) no incluye el 4.',2:'total acumula los valores; no cuenta cuántos hay.'},'total = 0\nfor n in range(1, 4):\n    total += n\nprint(total)'),
    q('cl2','ciclos',2,'reasoning','¿Qué ocurre al ejecutar este código?',['Imprime de 10 a 1','El ciclo no termina','No imprime nada'],1,
      'i aumenta y siempre será mayor que 0: la condición nunca deja de cumplirse.',
      {0:'Para bajar hasta 1 habría que restar: i -= 1.',2:'10 > 0 es verdadero, así que el cuerpo sí se ejecuta.'},'i = 10\nwhile i > 0:\n    print(i)\n    i += 1'),
    q('cl3','ciclos',2,'comprehension','¿Qué se imprime?',['SOL','S O L','sol'],0,
      'El ciclo recorre cada carácter; upper() lo pasa a mayúscula y end="" evita los saltos de línea.',
      {1:'end="" no añade espacios entre las letras.',2:'upper() convierte cada letra a mayúscula.'},'for letra in "sol":\n    print(letra.upper(), end="")'),
    q('cl4','ciclos',3,'guided','Debes pedir una clave hasta que la persona escriba «abrir». ¿Qué estructura usas?',
      ['while clave != "abrir": clave = input()','for clave in "abrir": clave = input()','if clave != "abrir": clave = input()'],0,
      'while repite mientras la condición se cumpla. No sabes de antemano cuántos intentos habrá.',
      {1:'for recorrería las cinco letras de "abrir": exactamente cinco intentos.',2:'if pregunta una sola vez.'}),

    q('fn1','funciones',1,'comprehension','¿Qué se imprime?',['9','10','8'],0,
      'doble(4) devuelve 8 y después se le suma 1.',
      {1:'Se suma 1 después de duplicar, no antes.',2:'Falta sumar 1 al valor devuelto.'},'def doble(n):\n    return n * 2\n\nprint(doble(4) + 1)'),
    q('fn2','funciones',2,'reasoning','¿Qué muestra la consola?',['«Hola Ana» y después None','«Hola Ana» dos veces','Solo «Hola Ana»'],0,
      'La función imprime, pero no tiene return: devuelve None, y print(x) lo muestra.',
      {1:'print(x) muestra el valor devuelto; no repite el saludo.',2:'print(x) también imprime algo: None.'},'def saludo(nombre):\n    print("Hola", nombre)\n\nx = saludo("Ana")\nprint(x)'),
    q('fn3','funciones',2,'comprehension','¿Qué se imprime?',['0','5','Un error'],0,
      'La asignación dentro de la función crea una variable local. La variable global sigue valiendo 0.',
      {1:'contador = 5 dentro de la función es una variable local distinta.',2:'No hay error: simplemente se crea una variable local.'},'contador = 0\n\ndef sumar():\n    contador = 5\n\nsumar()\nprint(contador)'),
    q('fn4','funciones',3,'guided','Completa la función para que devuelva el mayor de dos números sin imprimir nada.',
      ['return a if a > b else b','print(max(a, b))','a > b'],0,
      'return entrega el valor a quien llama a la función.',
      {1:'print muestra el valor, pero la función devolvería None.',2:'La expresión se evalúa y se descarta: la función devolvería None.'},'def mayor(a, b):\n    ____'),

    q('ed1','estructuras_datos',1,'comprehension','¿Qué se imprime?',['rojo','verde','azul'],1,
      'Los índices empiezan en 0: colores[1] es el segundo elemento.',
      {0:'rojo está en el índice 0.',2:'azul está en el índice 2.'},'colores = ["rojo", "verde", "azul"]\nprint(colores[1])'),
    q('ed2','estructuras_datos',2,'reasoning','Necesitas encontrar rápidamente el teléfono de una persona a partir de su nombre. ¿Qué estructura usas?',
      ['Una lista de teléfonos','Un diccionario nombre → teléfono','Un conjunto de nombres'],1,
      'Un diccionario asocia cada clave con su valor y la búsqueda por clave es directa.',
      {0:'En una lista tendrías que recorrerla y no sabrías a quién pertenece cada número.',2:'Un conjunto guarda nombres sin asociarles un teléfono.'}),
    q('ed3','estructuras_datos',2,'comprehension','¿Qué se imprime?',['2 5','3 5','2 3'],0,
      'Hay dos claves (pan y leche) y el valor de pan pasó de 3 a 5.',
      {1:'len cuenta claves: pan y leche.',2:'stock["pan"] += 2 actualiza el valor a 5.'},'stock = {"pan": 3}\nstock["pan"] += 2\nstock["leche"] = 1\nprint(len(stock), stock["pan"])'),
    q('ed4','estructuras_datos',3,'guided','¿Qué instrucción elimina los valores repetidos de la lista nums si el orden no importa?',
      ['nums = list(set(nums))','nums = nums.sort()','nums = dict(nums)'],0,
      'Un conjunto (set) solo guarda valores únicos; list() lo vuelve a convertir en lista.',
      {1:'sort ordena en el lugar y devuelve None: perderías la lista.',2:'dict espera pares clave-valor y fallaría con números sueltos.'}),

    q('al1','algoritmos_logica',1,'reasoning','Para encontrar el mayor número de una lista recorres sus valores. ¿Con qué valor conviene empezar la variable mayor?',
      ['Con el primer elemento de la lista','Con 0','Con -1'],0,
      'Si todos los valores fueran negativos, 0 o -1 darían un resultado que no está en la lista.',
      {1:'Con [-5, -2] devolvería 0, que no está en la lista.',2:'Con [-5, -9] devolvería -1, que no está en la lista.'}),
    q('al2','algoritmos_logica',2,'comprehension','La búsqueda binaria divide el rango a la mitad en cada paso. ¿Qué requisito debe cumplir la lista?',
      ['Debe estar ordenada','No debe tener valores repetidos','Debe tener un número par de elementos'],0,
      'Comparar con el centro solo indica la mitad correcta si los datos están ordenados.',
      {1:'Funciona con valores repetidos; el requisito es el orden.',2:'El tamaño puede ser par o impar.'}),
    q('al3','algoritmos_logica',2,'reasoning','Escribiste una función que calcula el promedio de una lista. ¿Qué caso de prueba es más importante añadir?',
      ['Una lista vacía','Una lista con 100 números','Una lista ya ordenada'],0,
      'Con una lista vacía dividirías entre cero: es el caso límite que rompe el programa.',
      {1:'Más datos no cambian la lógica ni exponen un fallo nuevo.',2:'El orden no afecta al promedio.'}),
    q('al4','algoritmos_logica',3,'guided','Una lista ordenada tiene 1 000 elementos. ¿Cuántas comparaciones necesita, como máximo, la búsqueda binaria?',
      ['Unas 10','Unas 500','1 000'],0,
      'Cada paso divide el rango a la mitad: 2¹⁰ = 1 024, así que bastan unas 10 comparaciones.',
      {1:'Eso equivaldría a revisar la mitad de los elementos uno por uno.',2:'Ese es el peor caso de la búsqueda lineal.'}),

    q('dp1','depuracion_lectura',1,'comprehension','Python muestra «NameError: name \'totl\' is not defined». ¿Qué significa?',
      ['Se usa un nombre que no existe, probablemente mal escrito','El valor de total es demasiado grande','Falta un paréntesis'],0,
      'NameError aparece al usar un nombre no definido. Compara totl con total.',
      {1:'Los números grandes no producen NameError.',2:'Un paréntesis faltante produce SyntaxError.'}),
    q('dp2','depuracion_lectura',2,'comprehension','¿Qué ocurre al ejecutar este código?',
      ['Imprime los tres valores y luego aparece IndexError','Imprime los tres valores sin error','Aparece IndexError antes de imprimir nada'],0,
      'range(len(datos) + 1) llega al índice 3, que no existe: un error de uno de más (off-by-one).',
      {1:'El último índice válido es 2, pero el ciclo llega hasta 3.',2:'Los índices 0, 1 y 2 funcionan antes del fallo.'},'datos = [4, 8, 15]\nfor i in range(len(datos) + 1):\n    print(datos[i])'),
    q('dp3','depuracion_lectura',2,'reasoning','¿Qué ocurre y por qué?',
      ['TypeError: compara texto con un número','SyntaxError: falta un paréntesis','Nada raro: imprime adulto'],0,
      'edad es texto (str). Python 3 no compara str con int; convierte antes con int(edad).',
      {1:'La sintaxis es correcta; el problema es el tipo de dato.',2:'Python 3 no permite comparar "18" con 18 mediante >=.'},'edad = "18"\nif edad >= 18:\n    print("adulto")'),
    q('dp4','depuracion_lectura',3,'guided','Esta función tiene un fallo. ¿Qué caso de prueba lo expone?',
      ['maximo(2, 9) → se espera 9','maximo(9, 2) → se espera 9','maximo(5, 5) → se espera 5'],0,
      'Cuando b es mayor, la función devuelve a por error. Los otros casos pasan por casualidad.',
      {1:'Aquí a es el mayor, así que la función acierta por casualidad.',2:'Con valores iguales, devolver a es correcto.'},'def maximo(a, b):\n    if a > b:\n        return a\n    return a'),

    q('po1','poo',1,'comprehension','¿Qué es un objeto en Python?',
      ['Un ejemplar creado a partir de una clase, con datos y comportamiento','Un archivo con extensión .py','Un tipo de ciclo'],0,
      'La clase es el molde; cada objeto es un ejemplar con sus propios atributos.',
      {1:'Un archivo .py es un módulo.',2:'Los ciclos son estructuras de control.'}),
    q('po2','poo',2,'comprehension','¿Qué se imprime?',['150','100','50'],0,
      '__init__ fija el saldo en 100 y depositar suma 50 al atributo del mismo objeto.',
      {1:'depositar modifica self.saldo.',2:'El saldo inicial no se pierde: se le suma el depósito.'},
      'class Cuenta:\n    def __init__(self, saldo):\n        self.saldo = saldo\n\n    def depositar(self, monto):\n        self.saldo += monto\n\nc = Cuenta(100)\nc.depositar(50)\nprint(c.saldo)'),
    q('po3','poo',2,'reasoning','Con la misma clase Cuenta, ¿qué se imprime?',['10','15','Un error'],0,
      'Cada objeto tiene sus propios atributos: cambiar a no afecta a b.',
      {1:'a y b son objetos distintos.',2:'Ambos objetos se crean correctamente.'},
      'class Cuenta:\n    def __init__(self, saldo):\n        self.saldo = saldo\n\n    def depositar(self, monto):\n        self.saldo += monto\n\na = Cuenta(10)\nb = Cuenta(10)\na.depositar(5)\nprint(b.saldo)'),
    q('po4','poo',3,'guided','Las clases Perro y Gato necesitan el mismo método comer(). ¿Qué diseño evita repetir ese código?',
      ['Crear una clase Animal con comer() y heredar de ella','Copiar comer() en ambas clases','Escribir una función distinta para cada animal'],0,
      'La herencia permite que ambas clases reutilicen el método común.',
      {1:'Duplicar el código obliga a corregirlo en dos lugares.',2:'Multiplica funciones casi iguales en lugar de compartir una.'})
  ];
  // Ampliación (diagnostic-bank-extra.js): ocho preguntas más por competencia.
  const extra = typeof diagnosticBankExtra !== 'undefined' ? diagnosticBankExtra : typeof require === 'function' ? require('./diagnostic-bank-extra.js') : [];
  questions.push(...extra);
  const byId = new Map(questions.map(item => [item.id, item]));
  const optionId = index => 'opt_' + 'abcd'[index];
  const optionIndex = id => typeof id === 'string' ? 'abcd'.indexOf(id.slice(4)) : -1;
  const legacy = ['lectura', 'repartir', 'limite'];

  /* Respuestas efectivas: las del diagnóstico nuevo y, si faltan, las tres históricas. */
  function answersOf(state) {
    const answers = {...state.competencyAssessment.answers};
    for (const id of legacy) {
      const text = state.diagnosticAnswers[id];
      const item = byId.get(id);
      if (!answers[id] && text !== undefined && item.options.includes(text)) {
        answers[id] = {selectedOptionId: optionId(item.options.indexOf(text)), isDontKnow:false, answeredAt:null};
      }
    }
    return answers;
  }
  const isCorrect = (item, answer) => Boolean(answer) && !answer.isDontKnow && optionIndex(answer.selectedOptionId) === item.answer;

  /* Número estable a partir de un texto (FNV-1a): elige preguntas y orden de opciones sin azar. */
  function hash(text) {
    let h = 2166136261;
    for (const char of String(text)) { h ^= char.codePointAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  /* Cada intento se identifica por su primera respuesta: al repetir el diagnóstico salen otras preguntas. */
  function attemptKey(answers) {
    let first = '';
    for (const answer of Object.values(answers)) {
      if (typeof answer?.answeredAt === 'string' && (!first || answer.answeredAt < first)) first = answer.answeredAt;
    }
    return first;
  }
  /* Elige una pregunta del nivel pedido. Si alguna ya está respondida se reutiliza (la más antigua
     primero), así el recorrido de un intento a medias nunca cambia. */
  function pick(pool, level, used, answers, seed) {
    const candidates = pool.filter(item => item.level === level && !used.includes(item));
    const answered = candidates.filter(item => answers[item.id])
      .sort((a, b) => String(answers[a.id].answeredAt || '').localeCompare(String(answers[b.id].answeredAt || '')));
    return answered[0] || candidates[seed % candidates.length];
  }
  /* Ruta adaptativa por competencia: empieza en nivel 2; acierto → nivel 3, fallo → nivel 1;
     si las dos respuestas discrepan se añade otra pregunta de nivel 2 como desempate. */
  function planFor(comp, answers) {
    const pool = questions.filter(item => item.comp === comp.id);
    const key = attemptKey(answers);
    const seed = step => hash(comp.id + '|' + key + '|' + step);
    const plan = [];
    const first = pick(pool, 2, plan, answers, seed(1));
    plan.push(first);
    if (!answers[first.id]) return {plan, done:false};
    const second = pick(pool, isCorrect(first, answers[first.id]) ? 3 : 1, plan, answers, seed(2));
    plan.push(second);
    if (!answers[second.id]) return {plan, done:false};
    if (isCorrect(first, answers[first.id]) !== isCorrect(second, answers[second.id])) {
      const third = pick(pool, 2, plan, answers, seed(3));
      plan.push(third);
      if (!answers[third.id]) return {plan, done:false};
    }
    return {plan, done:true};
  }
  /* Orden en pantalla de las opciones (rotación estable por pregunta). La respuesta se sigue
     guardando con el índice original (opt_a…), así que el orden visible no afecta a lo guardado. */
  function order(item) {
    const count = item.options.length;
    const shift = hash(item.id) % count;
    return Array.from({length: count}, (_, i) => (i + shift) % count);
  }
  const selfAnswered = (state, index) => ['si','medio','no'].includes(state.diagnosis[index]);

  /* Siguiente pantalla: autopercepción previa, pregunta pendiente o cierre. */
  function next(state) {
    const answers = answersOf(state);
    for (const comp of competencies) {
      const {plan, done} = planFor(comp, answers);
      if (done) continue;
      const answeredHere = plan.filter(item => answers[item.id]).length;
      if (!answeredHere && comp.self !== null && !selfAnswered(state, comp.self)) return {kind:'self', comp};
      return {kind:'question', comp, item: plan.find(item => !answers[item.id])};
    }
    if (closingSelf.some(i => !selfAnswered(state, i))) return {kind:'closing'};
    return {kind:'done'};
  }
  function progress(state) {
    const answers = answersOf(state);
    let answered = 0, expected = 0;
    for (const comp of competencies) {
      const {plan, done} = planFor(comp, answers);
      const count = plan.filter(item => answers[item.id]).length;
      answered += count;
      expected += done ? count : Math.max(2, plan.length);
    }
    return {answered, expected};
  }
  /* Clasificación de la especificación 03_01 §5 y estimación beta-binomial orientativa. */
  function classify(c, w, d) {
    const n = c + w + d;
    if (!n) return 'not_evaluated';
    const p = c / n;
    if (c >= 2 && p >= 0.85 && d === 0) return 'mastered_diagnostic';
    if (c === 0 || p < 0.5) return 'needs_reinforcement';
    return 'partial';
  }
  function results(state) {
    const answers = answersOf(state);
    const rows = competencies.map(comp => {
      const asked = questions.filter(item => item.comp === comp.id && answers[item.id]);
      const c = asked.filter(item => isCorrect(item, answers[item.id])).length;
      const d = asked.filter(item => answers[item.id].isDontKnow).length;
      const w = asked.length - c - d;
      const self = comp.self === null ? null : state.diagnosis[comp.self] || null;
      return {comp, asked, c, w, d, n: asked.length, status: classify(c, w, d), self};
    });
    const all = rows.flatMap(r => r.asked);
    const weight = all.reduce((sum, item) => sum + item.level, 0);
    const earned = all.filter(item => isCorrect(item, answers[item.id])).reduce((sum, item) => sum + item.level, 0);
    const score = weight ? earned / weight : 0;
    const correct = all.filter(item => isCorrect(item, answers[item.id])).length;
    const a = 1 + correct, b = 1 + all.length - correct;
    const sd = Math.sqrt(a * b / ((a + b) ** 2 * (a + b + 1)));
    const level = !all.length ? null : score < 0.35 ? 'Inicial' : score < 0.6 ? 'Básico' : score < 0.8 ? 'Intermedio' : 'Avanzado';
    const start = rows.find(r => r.status === 'needs_reinforcement') || rows.find(r => r.status === 'partial') || null;
    return {rows, answered: all.length, correct, score, level, margin: Math.round(128 * sd), start};
  }
  function record(state, item, choice) {
    const now = new Date().toISOString();
    state.competencyAssessment.answers[item.id] = choice === 'unsure'
      ? {selectedOptionId:null, isDontKnow:true, answeredAt:now}
      : {selectedOptionId:optionId(choice), isDontKnow:false, answeredAt:now};
    state.competencyAssessment.status = 'in_progress';
    state.competencyAssessment.updatedAt = now;
  }
  function finish(state) {
    state.competencyAssessment.status = 'completed';
    state.competencyAssessment.updatedAt = new Date().toISOString();
  }
  return {competencies, closingSelf, questions, types, byId, answersOf, isCorrect, optionId, optionIndex, next, progress, results, record, finish, classify, order, studyTarget};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = smartDiagnostic;
