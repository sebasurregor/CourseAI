/* Una traza breve para explorar la técnica central de cada unidad histórica. */
const unitExamples = [
  {code:'print("Mi primer taller")', trace:['taller.py','Python','Mi primer taller'], ask:'¿Qué línea verás en la terminal?', note:'print envía el texto a la salida estándar.'},
  {code:'precio = 12\nunidades = 3\nprint(precio * unidades)', trace:['12 × 3','36','imprimir'], ask:'Antes de mirar la salida, duplica mentalmente las unidades.', note:'El precio se conserva. Al duplicar las unidades también se duplica el total.'},
  {code:'stock = {"lápiz": 3}\nstock["lápiz"] += 2\nprint(stock["lápiz"])', trace:['clave: lápiz','3 + 2','5'], ask:'¿Qué cambia al reponer dos lápices?', note:'La clave identifica el artículo. Su valor guarda la cantidad disponible.'},
  {code:'def doble(n):\n    return n * 2\n\nassert doble(0) == 0', trace:['entrada 0','doble(0)','esperado 0'], ask:'¿Qué comprobarías además del caso cero?', note:'Un caso positivo y otro negativo ayudan a descubrir implementaciones que siempre devuelven cero.'},
  {code:'class Caja:\n    def __init__(self, peso):\n        self.peso = peso\n\nprint(Caja(4).peso)', trace:['Caja','instancia','peso: 4'], ask:'¿Dónde quedaría el peso de una segunda caja?', note:'Cada instancia conserva sus propios atributos.'},
  {code:'const boton = document.querySelector("button");\nboton.addEventListener("click", () => {\n  boton.textContent = "Listo";\n});', trace:['clic','escuchador','texto: Listo'], ask:'¿Cuándo cambia el texto del botón?', note:'Registrar el escuchador prepara la interacción. El cambio ocurre cuando se recibe el clic.'},
  {code:'SELECT nombre\nFROM cursos\nWHERE horas >= 3;', trace:['tabla cursos','filtrar horas','nombres'], ask:'¿Aparece un curso de exactamente tres horas?', note:'El operador >= incluye el valor límite.'},
  {code:'def puede_entregar(pendientes):\n    return pendientes == 0\n\nassert puede_entregar(0)\nassert not puede_entregar(1)', trace:['criterio','implementación','pruebas'], ask:'¿Cómo expresarías una regla de aceptación como una prueba?', note:'El par de pruebas concreta cuándo aceptar y cuándo rechazar la entrega.'}
];
