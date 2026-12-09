/* Visualizaciones paso a paso de las lecciones de Python. `line` es la línea que está a punto de
   ejecutarse (0 = el programa terminó); `vars`, `lists`, `out`, `stack` y `returns` describen el estado
   en ese momento. Los pasos se generaron con tools/python-trace.py y tests/lessons-python.test.mjs
   comprueba que coinciden con la ejecución real; las notas son explicaciones propias de la academia. */
const lessonTraces = (() => {
  const traces = {
    'ciclo-while': {
      code: 'n = 3\nwhile n > 0:\n    print(n)\n    n = n - 1\nprint("¡despegue!")',
      steps: [
        {line:1,vars:{},out:'',note:'El programa empieza: todavía no existe ninguna variable.'},
        {line:2,vars:{n:'3'},out:'',note:'n vale 3. El while pregunta: ¿3 > 0? Sí, entra en la vuelta 1.'},
        {line:3,vars:{n:'3'},out:'',note:'Dentro del bloque: se imprime el valor actual de n.'},
        {line:4,vars:{n:'3'},out:'3\n',note:'Esta línea acerca n a cero. Sin ella, el ciclo no terminaría.'},
        {line:2,vars:{n:'2'},out:'3\n',note:'De vuelta a la condición: ¿2 > 0? Sí, vuelta 2.'},
        {line:3,vars:{n:'2'},out:'3\n',note:'Ahora se imprimirá el valor actual: 2.'},
        {line:4,vars:{n:'2'},out:'3\n2\n',note:'n pasa de 2 a 1.'},
        {line:2,vars:{n:'1'},out:'3\n2\n',note:'¿1 > 0? Sí, vuelta 3.'},
        {line:3,vars:{n:'1'},out:'3\n2\n',note:'Ahora se imprimirá 1.'},
        {line:4,vars:{n:'1'},out:'3\n2\n1\n',note:'n pasa de 1 a 0.'},
        {line:2,vars:{n:'0'},out:'3\n2\n1\n',note:'¿0 > 0? No: la condición es falsa y el ciclo termina.'},
        {line:5,vars:{n:'0'},out:'3\n2\n1\n',note:'El programa sigue con la primera línea fuera del bloque.'},
        {line:0,vars:{n:'0'},out:'3\n2\n1\n¡despegue!\n',note:'Fin: la condición se revisó 4 veces y el bloque se ejecutó 3.'}
      ]
    },
    'ciclo-for': {
      code: 'total = 0\nfor precio in [4, 10, 6]:\n    total = total + precio\nprint(total)',
      steps: [
        {line:1,vars:{},out:'',note:'El acumulador total empieza en 0, antes del ciclo.'},
        {line:2,vars:{total:'0'},out:'',note:'for toma el primer elemento de la lista y lo guarda en precio.'},
        {line:3,vars:{total:'0',precio:'4'},out:'',note:'Vuelta 1 con precio = 4: total pasará de 0 a 4.'},
        {line:2,vars:{total:'4',precio:'4'},out:'',note:'for avanza al siguiente elemento.'},
        {line:3,vars:{total:'4',precio:'10'},out:'',note:'Vuelta 2 con precio = 10: total pasará de 4 a 14.'},
        {line:2,vars:{total:'14',precio:'10'},out:'',note:'Queda un elemento por recorrer.'},
        {line:3,vars:{total:'14',precio:'6'},out:'',note:'Vuelta 3 con precio = 6: total pasará de 14 a 20.'},
        {line:2,vars:{total:'20',precio:'6'},out:'',note:'No quedan elementos: el ciclo termina solo, sin condición que escribir.'},
        {line:4,vars:{total:'20',precio:'6'},out:'',note:'Fuera del ciclo se imprime el resultado acumulado.'},
        {line:0,vars:{total:'20',precio:'6'},out:'20\n',note:'Fin: una vuelta por elemento. precio conserva el último valor.'}
      ]
    },
    funciones: {
      code: 'def area(base, altura):\n    resultado = base * altura\n    return resultado\n\nsala = area(4, 3)\npatio = area(2, 5)\nprint(sala + patio)',
      steps: [
        {line:1,vars:{},out:'',note:'def define la función area, pero todavía no la ejecuta.'},
        {line:5,vars:{},out:'',note:'Primera llamada: area(4, 3).'},
        {line:2,vars:{base:'4',altura:'3'},out:'',stack:['programa','area'],note:'Dentro de area: los parámetros reciben los argumentos, base = 4 y altura = 3.'},
        {line:3,vars:{base:'4',altura:'3',resultado:'12'},out:'',stack:['programa','area'],note:'resultado es una variable local: solo existe dentro de esta llamada.'},
        {line:3,vars:{base:'4',altura:'3',resultado:'12'},out:'',stack:['programa','area'],returns:'12',note:'return entrega 12 a quien llamó y la llamada termina.'},
        {line:6,vars:{sala:'12'},out:'',note:'De vuelta al programa: sala guarda el valor devuelto. base y altura ya no existen.'},
        {line:2,vars:{base:'2',altura:'5'},out:'',stack:['programa','area'],note:'Segunda llamada con otros argumentos: el mismo código, otros valores.'},
        {line:3,vars:{base:'2',altura:'5',resultado:'10'},out:'',stack:['programa','area'],note:'Se calcula 2 × 5.'},
        {line:3,vars:{base:'2',altura:'5',resultado:'10'},out:'',stack:['programa','area'],returns:'10',note:'Esta llamada devuelve 10.'},
        {line:7,vars:{sala:'12',patio:'10'},out:'',note:'Los dos resultados se pueden combinar porque se devolvieron, no se imprimieron.'},
        {line:0,vars:{sala:'12',patio:'10'},out:'22\n',note:'Fin: una sola definición sirvió para dos cálculos.'}
      ]
    },
    listas: {
      code: 'notas = [3, 5, 4]\nnotas[0] = 4\nnotas.append(2)\nultima = notas[-1]\nprint(notas[1], len(notas), ultima)',
      steps: [
        {line:1,vars:{},out:'',note:'Se crea una lista con tres elementos.'},
        {line:2,vars:{notas:'[3, 5, 4]'},lists:{notas:['3','5','4']},out:'',note:'Los índices empiezan en 0: notas[0] es el 3 del principio.'},
        {line:3,vars:{notas:'[4, 5, 4]'},lists:{notas:['4','5','4']},out:'',note:'La asignación cambió solo la posición 0. La lista es la misma, modificada.'},
        {line:4,vars:{notas:'[4, 5, 4, 2]'},lists:{notas:['4','5','4','2']},out:'',note:'append añadió el 2 al final, en el nuevo índice 3.'},
        {line:5,vars:{notas:'[4, 5, 4, 2]',ultima:'2'},lists:{notas:['4','5','4','2']},out:'',note:'El índice -1 cuenta desde el final: es el último elemento.'},
        {line:0,vars:{notas:'[4, 5, 4, 2]',ultima:'2'},lists:{notas:['4','5','4','2']},out:'5 4 2\n',note:'notas[1] es el segundo elemento y len cuenta 4 elementos.'}
      ]
    },
    cadenas: {
      code: "etiqueta = \"  Río Sur  \"\nlimpia = etiqueta.strip()\nprint(limpia[:3].lower())",
      steps: [
        {line:1,vars:{},out:"",note:"La etiqueta llega con espacios al principio y al final."},
        {line:2,vars:{etiqueta:"'  Río Sur  '"},out:"",note:"strip toma el texto de la etiqueta y limpia sus extremos."},
        {line:3,vars:{etiqueta:"'  Río Sur  '",limpia:"'Río Sur'"},out:"",note:"limpia conserva el espacio entre Río y Sur. Toma los primeros tres caracteres."},
        {line:0,vars:{etiqueta:"'  Río Sur  '",limpia:"'Río Sur'"},out:"río\n",note:"La salida tiene solo el fragmento río en minúsculas."}
      ]
    },
    diccionarios: {
      code: "votos = {\"roble\": 1}\nclave = \"azul\"\nvotos[clave] = votos.get(clave, 0) + 1\nprint(votos[\"azul\"], len(votos))",
      steps: [
        {line:1,vars:{},out:"",note:"El diccionario comienza con un voto registrado para roble."},
        {line:2,vars:{votos:"{'roble': 1}"},out:"",note:"La siguiente clave que procesaremos es azul."},
        {line:3,vars:{votos:"{'roble': 1}",clave:"'azul'"},out:"",note:"azul todavía no existe. get da cero y la asignación guarda uno."},
        {line:4,vars:{votos:"{'roble': 1, 'azul': 1}",clave:"'azul'"},out:"",note:"Ahora hay dos claves. Consulta el valor de azul y el tamaño del diccionario."},
        {line:0,vars:{votos:"{'roble': 1, 'azul': 1}",clave:"'azul'"},out:"1 2\n",note:"La salida confirma un voto para azul y dos claves en total."}
      ]
    },
    busqueda: {
      code: "datos = [2, 5, 8, 12, 17]\nobjetivo = 12\nizq, der = 0, len(datos) - 1\nwhile izq <= der:\n    medio = (izq + der) // 2\n    if datos[medio] == objetivo:\n        print(medio)\n        break\n    if datos[medio] < objetivo:\n        izq = medio + 1\n    else:\n        der = medio - 1",
      steps: [
        {line:1,vars:{},out:"",note:"Los identificadores llegan ordenados de menor a mayor."},
        {line:2,vars:{datos:"[2, 5, 8, 12, 17]"},lists:{datos:["2","5","8","12","17"]},out:"",note:"El identificador que vamos a buscar es el 12."},
        {line:3,vars:{datos:"[2, 5, 8, 12, 17]",objetivo:"12"},lists:{datos:["2","5","8","12","17"]},out:"",note:"Las cotas iniciales cubren todas las posiciones válidas."},
        {line:4,vars:{datos:"[2, 5, 8, 12, 17]",objetivo:"12",izq:"0",der:"4"},lists:{datos:["2","5","8","12","17"]},out:"",note:"El intervalo de 0 a 4 aún tiene posiciones por explorar."},
        {line:5,vars:{datos:"[2, 5, 8, 12, 17]",objetivo:"12",izq:"0",der:"4"},lists:{datos:["2","5","8","12","17"]},out:"",note:"Calcula el centro con división entera. En esta vuelta es 2."},
        {line:6,vars:{datos:"[2, 5, 8, 12, 17]",objetivo:"12",izq:"0",der:"4",medio:"2"},lists:{datos:["2","5","8","12","17"]},out:"",note:"En el índice 2 hay un 8, distinto del objetivo."},
        {line:9,vars:{datos:"[2, 5, 8, 12, 17]",objetivo:"12",izq:"0",der:"4",medio:"2"},lists:{datos:["2","5","8","12","17"]},out:"",note:"Como 8 es menor que 12, descarta este centro y todo lo que queda a su izquierda."},
        {line:10,vars:{datos:"[2, 5, 8, 12, 17]",objetivo:"12",izq:"0",der:"4",medio:"2"},lists:{datos:["2","5","8","12","17"]},out:"",note:"El siguiente intervalo comienza en 3."},
        {line:4,vars:{datos:"[2, 5, 8, 12, 17]",objetivo:"12",izq:"3",der:"4",medio:"2"},lists:{datos:["2","5","8","12","17"]},out:"",note:"Todavía puedes revisar las posiciones 3 y 4."},
        {line:5,vars:{datos:"[2, 5, 8, 12, 17]",objetivo:"12",izq:"3",der:"4",medio:"2"},lists:{datos:["2","5","8","12","17"]},out:"",note:"El centro del intervalo 3 a 4 cae en el índice 3."},
        {line:6,vars:{datos:"[2, 5, 8, 12, 17]",objetivo:"12",izq:"3",der:"4",medio:"3"},lists:{datos:["2","5","8","12","17"]},out:"",note:"En el índice 3 está el 12. Ya hay una coincidencia."},
        {line:7,vars:{datos:"[2, 5, 8, 12, 17]",objetivo:"12",izq:"3",der:"4",medio:"3"},lists:{datos:["2","5","8","12","17"]},out:"",note:"Se imprime el índice, que empieza a contarse desde cero."},
        {line:8,vars:{datos:"[2, 5, 8, 12, 17]",objetivo:"12",izq:"3",der:"4",medio:"3"},lists:{datos:["2","5","8","12","17"]},out:"3\n",note:"break termina la búsqueda en cuanto encuentra el dato."},
        {line:0,vars:{datos:"[2, 5, 8, 12, 17]",objetivo:"12",izq:"3",der:"4",medio:"3"},lists:{datos:["2","5","8","12","17"]},out:"3\n",note:"Se encontró el objetivo en dos comparaciones de centro."}
      ]
    }
  };
  for (const trace of Object.values(traces)) {
    for (const step of trace.steps) Object.freeze(step);
    Object.freeze(trace.steps);
    Object.freeze(trace);
  }
  return Object.freeze(traces);
})();
if (typeof module !== 'undefined' && module.exports) module.exports = lessonTraces;
