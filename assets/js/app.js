const phases = [
 {id:0,title:'Preparar el entorno y el flujo de trabajo',duration:'1 semana',objective:'Poder crear, ejecutar y guardar un programa de forma ordenada.',topics:['Instalar un editor, Python y Node.js según los lenguajes que estés utilizando. Comprueba las versiones en sus sitios oficiales.','Aprender terminal: rutas, carpetas, archivos, ejecución de programas y comandos básicos.','Crear una cuenta y repositorio de GitHub; practicar init, status, add, commit, log, pull y push.','Aprender README, .gitignore y estructura sencilla de carpetas.','Diferenciar editor, intérprete/runtime, terminal, paquete y entorno virtual.'],practice:['Ejecutar un programa que imprima un mensaje desde la terminal.','Crear un repositorio y realizar cinco commits pequeños con mensajes claros.','Crear un entorno virtual de Python e instalar una dependencia de prueba.'],project:'Crear un repositorio llamado ruta-programacion con una carpeta por semana, un README con tus objetivos y un primer programa ejecutable.',criteria:['Puedo ejecutar un archivo desde la terminal.','Puedo explicar para qué sirven Git y GitHub.','Puedo guardar cambios y consultar el historial sin perder archivos.'],questions:[
  {q:'¿Para qué sirve Git principalmente?',options:['Para diseñar páginas web.','Para registrar y gestionar cambios en el código.','Para ejecutar Python en el navegador.'],a:1,why:'Git registra el historial de cambios. GitHub es una plataforma para alojar repositorios y colaborar.'},
  {q:'¿Qué describe mejor a la terminal?',options:['Una interfaz para escribir y ejecutar comandos.','Un lenguaje de programación.','Una base de datos.'],a:0,why:'La terminal permite interactuar con el sistema mediante comandos, como moverte por carpetas o ejecutar programas.'},
  {q:'¿Qué conviene guardar en .gitignore?',options:['El código fuente principal.','Archivos generados, dependencias locales o secretos que no deben versionarse.','El README.'],a:1,why:'.gitignore evita que ciertos archivos locales o sensibles se agreguen accidentalmente al repositorio.'}
 ]},
 {id:1,title:'Fundamentos y pensamiento algorítmico',duration:'3–5 semanas',objective:'Resolver problemas pequeños con código propio, sin depender de una plantilla.',topics:['Definir un problema: qué recibe, qué debe producir y qué reglas debe respetar.','Escribir pasos en lenguaje natural y pseudocódigo antes de programar.','Variables, constantes, tipos primitivos, operadores aritméticos y lógicos.','Entrada y salida por consola; conversiones y validación de datos.','Condicionales if/else y operadores booleanos.','Ciclos for y while; contadores, acumuladores y ciclos anidados.','Funciones: parámetros, argumentos, retorno, alcance y descomposición.','Errores de sintaxis, ejecución y lógica; primeras prácticas con depurador.'],practice:['Convertidor de temperatura y conversor de unidades.','Determinar si un número es par, impar, positivo o múltiplo de otro.','Calcular el promedio simple y ponderado de un estudiante.','Encontrar el mayor de tres números sin usar una función incorporada.','Crear tablas de multiplicar y sumar números dentro de un intervalo.','Validar una nota entre 0 y 5 y volver a pedirla si está fuera del rango.'],project:'Calculadora académica en consola: recibe varias notas y sus porcentajes, verifica que los pesos sumen 100 % y calcula la nota final o la nota necesaria en una evaluación pendiente.',criteria:['Puedo explicar el algoritmo antes de mirar el código.','Puedo escribir funciones que reciben datos y devuelven resultados.','Sé probar entradas válidas, inválidas y casos límite.','Puedo resolver ejercicios sencillos en un archivo vacío.'],questions:[
  {q:'¿Qué debería aclararse antes de escribir el código?',options:['El color de la interfaz.','Entradas, reglas, restricciones y resultado esperado.','El framework más popular.'],a:1,why:'Entender el problema primero permite diseñar pasos y comprobar que la solución responde a lo solicitado.'},
  {q:'¿Cuál es la diferencia principal entre print y return en una función?',options:['Son exactamente iguales.','print muestra un valor; return entrega un resultado al código que llamó la función.','return solo sirve para texto.'],a:1,why:'return permite reutilizar el resultado en otras operaciones; print solo lo muestra.'},
  {q:'¿Qué conjunto de pruebas es más útil para validar una nota entre 0 y 5?',options:['Solo probar 4.0.','Probar un valor normal, los límites y valores fuera del rango.','Probar únicamente números negativos.'],a:1,why:'Los casos normales, límites y entradas inválidas ayudan a detectar errores de validación.'}
 ]},
 {id:2,title:'Estructuras de datos y algoritmos básicos',duration:'4–6 semanas',objective:'Elegir estructuras apropiadas y entender cómo resolver problemas con colecciones.',topics:['Cadenas de texto: recorrido, búsqueda, corte, transformación y validación.','Listas/arreglos: índices, recorrido, inserción, eliminación y copia.','Diccionarios/objetos y mapas: clave-valor, búsqueda y actualización.','Conjuntos: elementos únicos, pertenencia, unión e intersección.','Matrices o listas de listas; recorridos simples y anidados.','Búsqueda lineal y binaria; ordenamiento básico y uso de funciones de ordenamiento.','Pilas y colas a nivel conceptual; recursión y caso base.','Complejidad intuitiva: distinguir crecimiento constante, lineal, logarítmico y cuadrático.'],practice:['Contar vocales, palabras y frecuencia de caracteres.','Eliminar duplicados conservando el orden original.','Encontrar el segundo número mayor de una lista.','Comprobar si una palabra es palíndroma ignorando espacios y mayúsculas.','Agrupar estudiantes por nota y calcular estadísticas.','Implementar búsqueda lineal y binaria y comparar cuándo se puede usar cada una.'],project:'Gestor de calificaciones o inventario en memoria: permite crear, listar, buscar, filtrar y actualizar elementos usando varias estructuras de datos.',criteria:['Sé explicar cuándo usar una lista, un diccionario o un conjunto.','Puedo recorrer y transformar colecciones sin modificar datos accidentalmente.','Puedo explicar por qué la búsqueda binaria requiere datos ordenados.','Puedo describir el coste aproximado de una solución sencilla.'],questions:[
  {q:'¿Qué estructura conviene para asociar el código de un curso con su nombre?',options:['Un diccionario o mapa clave-valor.','Una pila.','Una cadena de texto larga.'],a:0,why:'Los diccionarios y mapas permiten consultar valores a partir de una clave.'},
  {q:'¿Qué condición necesita la búsqueda binaria?',options:['Que la lista esté ordenada.','Que todos los elementos sean texto.','Que la lista tenga exactamente diez elementos.'],a:0,why:'La búsqueda binaria descarta mitades de la colección, por lo que necesita un orden que permita decidir qué mitad conservar.'},
  {q:'¿Qué significa que un algoritmo sea O(n) de forma intuitiva?',options:['Que siempre tarda un segundo.','Que el trabajo crece aproximadamente en proporción al número de elementos.','Que solo funciona con números.'],a:1,why:'O(n) describe un crecimiento lineal aproximado respecto al tamaño de la entrada.'}
 ]},
 {id:3,title:'Modularidad, archivos, depuración y pruebas',duration:'3–5 semanas',objective:'Pasar de scripts aislados a programas mantenibles y verificables.',topics:['Separar un programa en funciones y módulos con responsabilidades claras.','Leer y escribir archivos de texto, CSV y JSON.','Rutas y carpetas; manejo seguro de archivos y cierre de recursos.','Manejo de excepciones y errores propios; evitar capturar errores sin necesidad.','Depuración con breakpoints, inspección de variables y pila de llamadas.','Pruebas unitarias: casos normales, límites y errores esperados.','Estilo de código, nombres claros, formato consistente y documentación mínima.','Git: ramas simples, commits pequeños y mensajes que describan el cambio.'],practice:['Leer un CSV de gastos y calcular total, promedio y categoría más costosa.','Guardar y recuperar una lista de tareas en JSON.','Contar palabras de un archivo y generar un resumen.','Dividir un programa largo en módulos de datos, lógica e interfaz.','Escribir pruebas para las funciones de cálculo de la Fase 1.'],project:'Gestor de tareas persistente: guarda tareas en JSON, permite crear, buscar, filtrar, actualizar y borrar, y cuenta con pruebas para las funciones principales.',criteria:['Puedo dividir el programa en módulos sin mezclar interfaz y lógica.','Puedo explicar cómo se guardan y recuperan los datos.','Tengo pruebas para los casos normales y los límites.','Puedo localizar un error usando el depurador.'],questions:[
  {q:'¿Qué ventaja tiene separar la lógica de negocio de la interfaz?',options:['Hace que el programa no necesite pruebas.','Permite cambiar la interfaz sin reescribir las reglas del programa.','Obliga a usar más archivos aunque no tengan propósito.'],a:1,why:'Separar responsabilidades facilita probar, mantener y modificar el programa.'},
  {q:'¿Qué debería cubrir una prueba unitaria?',options:['Una función o unidad pequeña de comportamiento.','Toda la aplicación a la vez únicamente.','Solo la apariencia de la ventana.'],a:0,why:'Una prueba unitaria verifica una parte concreta de la lógica, incluyendo resultados y errores esperados.'},
  {q:'¿Qué formato es apropiado para guardar datos estructurados como una lista de tareas?',options:['JSON.','MP3.','PNG.'],a:0,why:'JSON representa estructuras de datos como objetos y listas, y puede leerse y escribirse desde muchos lenguajes.'}
 ]},
 {id:4,title:'Programación orientada a objetos y diseño',duration:'3–5 semanas',objective:'Modelar problemas sin crear clases innecesarias y organizar el comportamiento del programa.',topics:['Clases, objetos, atributos, métodos, constructor y estado.','Atributos de instancia y de clase; métodos especiales básicos.','Encapsulamiento y propiedades; validar el estado de los objetos.','Composición frente a herencia; cuándo una clase debe contener otra.','Principios de responsabilidad única y separación de capas.','Funciones puras y nociones de programación funcional: map, filter y reduce.','Pruebas de métodos y colaboración entre objetos.'],practice:['Modelar un libro, un estudiante y un curso con clases.','Crear una clase Cuenta con depósitos y retiros validados.','Refactorizar el gestor de tareas para separar modelo, almacenamiento e interfaz.','Comparar una solución con funciones y otra con clases y justificar la elección.'],project:'Sistema de biblioteca o inventario con entidades, reglas de negocio, persistencia separada y pruebas. No uses herencia si la composición resuelve el problema de forma más simple.',criteria:['Puedo explicar la diferencia entre clase e instancia.','Sé cuándo una función es suficiente y cuándo una clase aporta valor.','Puedo separar modelo, persistencia y presentación.','Puedo probar las reglas de negocio de forma independiente.'],questions:[
  {q:'¿Qué es una instancia?',options:['Un objeto concreto creado a partir de una clase.','El archivo donde se guardan los datos.','Una función que siempre devuelve texto.'],a:0,why:'La clase define una estructura y comportamiento; una instancia es un objeto concreto que los utiliza.'},
  {q:'¿Cuándo suele ser útil la composición?',options:['Cuando un objeto está formado por otros objetos o delega responsabilidades en ellos.','Cuando queremos evitar toda relación entre objetos.','Solo cuando el programa no usa funciones.'],a:0,why:'La composición permite construir comportamientos combinando objetos, y suele ser más flexible que jerarquías de herencia innecesarias.'},
  {q:'¿Cuándo conviene crear una clase?',options:['Siempre que exista una variable.','Cuando ayuda a representar estado y comportamiento relacionados.','Para reemplazar todas las funciones.'],a:1,why:'Las clases aportan valor cuando agrupan datos y operaciones relacionados; no son obligatorias para todo problema.'}
 ]},
 {id:5,title:'JavaScript y fundamentos de desarrollo web',duration:'4–6 semanas',objective:'Construir una página interactiva entendiendo la relación entre HTML, CSS y JavaScript.',topics:['HTML semántico y formularios; CSS básico, selectores, caja y diseño adaptable.','JavaScript: variables, tipos, operadores, condiciones, ciclos y funciones.','Arreglos, objetos, Map, Set, desestructuración y módulos.','DOM: seleccionar, crear y modificar elementos; eventos y formularios.','Depuración desde las herramientas del navegador.','JSON, localStorage y operaciones CRUD en el navegador.','Asincronía: promesas, async/await y manejo de errores.','Fetch y consumo de una API pública; noción de CORS y códigos HTTP.'],practice:['Calculadora interactiva con botones y validación.','Lista de tareas con filtros y persistencia local.','Formulario que valida campos y muestra errores comprensibles.','Página que consulta una API y presenta los datos de forma clara.'],project:'Aplicación web de tareas o seguimiento académico: interfaz HTML/CSS, interacciones con JavaScript, filtros, validación y almacenamiento local. Primero termina una versión funcional sin framework.',criteria:['Puedo explicar qué hace HTML, CSS y JavaScript en una página.','Puedo responder a un evento y actualizar el DOM.','Puedo hacer una petición y manejar respuestas y errores.','Puedo organizar JavaScript en módulos.'],questions:[
  {q:'¿Qué responsabilidad tiene principalmente HTML?',options:['Definir la estructura y el significado del contenido.','Controlar la base de datos.','Ejecutar consultas SQL.'],a:0,why:'HTML estructura el contenido; CSS presenta el diseño y JavaScript añade comportamiento.'},
  {q:'¿Qué es el DOM?',options:['Una base de datos relacional.','La representación estructurada de la página que JavaScript puede consultar y modificar.','Un gestor de paquetes de Python.'],a:1,why:'El DOM representa los elementos de un documento y permite interactuar con ellos desde JavaScript.'},
  {q:'¿Para qué sirve async/await?',options:['Para definir estilos CSS.','Para trabajar de forma más clara con operaciones asíncronas, como peticiones de red.','Para convertir un archivo en JSON automáticamente.'],a:1,why:'async/await permite escribir y manejar promesas con una sintaxis secuencial más legible.'}
 ]},
 {id:6,title:'SQL, bases de datos y servicios web',duration:'4–6 semanas',objective:'Guardar datos de forma estructurada y conectar programas con servicios externos.',topics:['Modelo relacional: tablas, filas, columnas, claves primarias y foráneas.','SQL: SELECT, WHERE, ORDER BY, GROUP BY, INSERT, UPDATE y DELETE.','JOIN, restricciones, índices y normalización básica.','Conectar desde Python o JavaScript; consultas parametrizadas.','HTTP: cliente-servidor, métodos, encabezados, cuerpo, JSON y códigos de estado.','Diseñar y consumir APIs REST; validar los datos recibidos.','Variables de entorno y protección de credenciales; nunca subir secretos al repositorio.'],practice:['Diseñar tablas para cursos, estudiantes y calificaciones.','Escribir consultas con filtros, agregaciones y JOIN.','Crear un programa que guarde favoritos y consultas en SQLite.','Consumir una API pública y manejar timeout, errores y datos incompletos.'],project:'Aplicación de seguimiento académico que guarde materias, actividades y notas en SQLite o PostgreSQL, con una API o interfaz básica para consultar y actualizar datos.',criteria:['Puedo diseñar tablas y explicar sus relaciones.','Puedo escribir consultas SQL con JOIN y agregaciones.','Uso consultas parametrizadas.','Puedo explicar el ciclo de una petición HTTP.'],questions:[
  {q:'¿Para qué sirve una clave primaria?',options:['Para identificar de forma única una fila de una tabla.','Para guardar el color de una página.','Para ejecutar el servidor.'],a:0,why:'La clave primaria identifica cada registro y permite relacionarlo con otras tablas.'},
  {q:'¿Por qué se usan consultas SQL parametrizadas?',options:['Para hacer la consulta más decorativa.','Para separar los datos del usuario de la estructura de la consulta y reducir riesgos de inyección SQL.','Para evitar usar una base de datos.'],a:1,why:'Los parámetros evitan concatenar directamente datos del usuario dentro de la consulta SQL.'},
  {q:'¿Qué representa HTTP 404?',options:['La petición fue exitosa.','No se encontró el recurso solicitado.','El servidor se apagó correctamente.'],a:1,why:'404 indica que el servidor no encontró el recurso pedido.'}
 ]},
 {id:7,title:'Aplicación completa e ingeniería de software',duration:'6–8 semanas',objective:'Construir, probar, documentar y mantener una aplicación pequeña de principio a fin.',topics:['Requisitos: usuarios, casos de uso, reglas de negocio y criterios de aceptación.','Diseño de pantallas y modelo de datos antes de programar.','Elegir un solo backend: Flask o FastAPI en Python, o Node.js con un framework apropiado en JavaScript.','Separar rutas/controladores, lógica de negocio y acceso a datos.','Validar entradas, manejar errores, registrar eventos y proteger datos.','Autenticación y autorización como conceptos; contraseñas siempre con hash seguro.','Pruebas unitarias e integración; documentación y README reproducible.','Publicar una versión de demostración siguiendo la documentación vigente del servicio elegido.'],practice:['Escribir requisitos y criterios de aceptación de una aplicación.','Crear una API CRUD y probarla con distintos datos.','Escribir pruebas para una ruta y para una regla de negocio.','Documentar instalación, configuración y ejecución local.'],project:'Proyecto integrador: gestor académico, administrador de gastos o bitácora técnica. Debe tener persistencia real, validaciones, pruebas, documentación y una interfaz utilizable.',criteria:['Puedo explicar el recorrido desde la acción del usuario hasta la base de datos.','Puedo instalar y ejecutar el proyecto siguiendo mi README.','Tengo pruebas y puedo corregir errores sin rehacer todo.','Puedo explicar las decisiones técnicas y sus limitaciones.'],questions:[
  {q:'¿Qué es un criterio de aceptación?',options:['Una condición verificable para determinar si una funcionalidad cumple lo solicitado.','El nombre del lenguaje usado.','Una lista de colores de la interfaz.'],a:0,why:'Los criterios de aceptación describen resultados observables que permiten comprobar si una necesidad quedó resuelta.'},
  {q:'¿Qué debería explicar un buen README?',options:['Solo quién escribió el programa.','Qué hace el proyecto y cómo instalarlo, configurarlo y ejecutarlo.','El código completo copiado en un documento.'],a:1,why:'El README permite que otra persona entienda y ejecute el proyecto sin tener que adivinar los pasos.'},
  {q:'¿Qué es más importante al cerrar un proyecto de aprendizaje?',options:['Que tenga muchos frameworks.','Que puedas demostrarlo, probarlo y explicar cómo funciona.','Que tenga muchas líneas de código.'],a:1,why:'La calidad de un proyecto depende de resolver un problema, funcionar, poder mantenerse y ser explicable; no de su tamaño.'}
 ]}
];
const weeks = [
 ['Entorno, terminal, Git y diagnóstico.','Repositorio creado, programa ejecutable y lista de temas por reforzar.'],
 ['Variables, tipos, operadores y entrada/salida.','Conversor de unidades con validación.'],
 ['Condicionales y lógica booleana.','Clasificador de notas y validador de rangos.'],
 ['Ciclos y funciones.','Calculadora de promedio con funciones separadas.'],
 ['Cadenas, listas y arreglos.','Analizador de texto y estadísticas de una lista.'],
 ['Diccionarios, objetos y conjuntos.','Contador de palabras y gestor de contactos en memoria.'],
 ['Búsqueda, ordenamiento y complejidad.','Comparación de búsqueda lineal y binaria.'],
 ['Archivos JSON/CSV y excepciones.','Gestor de tareas que guarda y recupera datos.'],
 ['Módulos, Git y pruebas unitarias.','Proyecto de tareas dividido en módulos y con pruebas.'],
 ['Clases, objetos y composición.','Modelo de inventario o biblioteca.'],
 ['HTML, CSS y JavaScript básico.','Página interactiva con formulario.'],
 ['DOM, eventos y almacenamiento local.','Lista web de tareas con filtros y persistencia.']
];
const exercises = [
 ['Saludo personalizado','Lee un nombre y muestra un saludo usando el dato ingresado.','Principiante'],
 ['Conversor de temperatura','Convierte Celsius a Fahrenheit y viceversa; valida la opción elegida.','Principiante'],
 ['Par o impar','Determina la clasificación de un entero, incluyendo cero.','Principiante'],
 ['Mayor de tres','Encuentra el mayor sin usar max; prueba empates.','Principiante'],
 ['Calculadora básica','Suma, resta, multiplica y divide; controla división por cero.','Principiante'],
 ['Tabla de multiplicar','Solicita un número y muestra su tabla hasta un límite.','Principiante'],
 ['Promedio ponderado','Valida notas y porcentajes; explica si no alcanza el mínimo.','Principiante'],
 ['Contar vocales','Cuenta vocales ignorando mayúsculas; prueba texto vacío.','Principiante'],
 ['Palíndromo','Compara el texto normalizado y explica qué normalización aplica.','Principiante'],
 ['Adivinar un número','Usa intentos limitados, pistas y validación de entrada.','Principiante'],
 ['Eliminar duplicados de una lista','Conserva el orden original y compara dos enfoques.','Básico sólido'],
 ['Frecuencia de palabras','Ignora mayúsculas y puntuación; muestra las cinco más frecuentes.','Básico sólido'],
 ['Segundo mayor','Maneja listas vacías, un solo elemento y números repetidos.','Básico sólido'],
 ['Agenda de contactos','Crear, buscar, actualizar, listar y eliminar contactos.','Básico sólido'],
 ['Analizador de calificaciones','Calcula promedio, máximo, mínimo y cantidad de aprobados.','Básico sólido'],
 ['Búsqueda binaria','Comprueba que los datos estén ordenados antes de buscar.','Básico sólido'],
 ['Gestor de tareas JSON','Guarda tareas y las recupera al reiniciar el programa.','Básico sólido'],
 ['Lector CSV','Lee gastos y agrupa totales por categoría.','Básico sólido'],
 ['Inventario orientado a objetos','Clases, composición, validación y persistencia.','Intermedio'],
 ['Pruebas para calculadora académica','Casos normales, límites y errores esperados.','Intermedio'],
 ['Refactorizar un programa','Separar interfaz, lógica y almacenamiento.','Intermedio'],
 ['Base de datos de cursos','Diseño relacional, claves y consultas JOIN.','Intermedio'],
 ['Cliente de API','Fetch/requests, JSON, timeout y manejo de errores.','Intermedio'],
 ['Lista web de tareas','DOM, eventos, filtros y localStorage.','Proyecto'],
 ['API CRUD','Rutas, validación, persistencia y pruebas.','Proyecto'],
 ['Dashboard académico','Combina datos, cálculos, filtros y visualización.','Proyecto']
];
const diagnostics = [
 'Puedo explicar qué son una variable, un tipo de dato y una expresión.',
 'Puedo usar condicionales y ciclos sin seguir un tutorial paso a paso.',
 'Puedo escribir una función con parámetros y valor de retorno.',
 'Sé recorrer y modificar listas/arreglos y diccionarios/objetos.',
 'Puedo dividir un problema en funciones pequeñas.',
 'Puedo leer un mensaje de error y localizar la causa probable.',
 'Puedo escribir y ejecutar pruebas para verificar un resultado.',
 'Sé usar Git para guardar cambios y recuperar versiones.',
 'He leído o escrito datos en archivos JSON/CSV.',
 'Entiendo tablas, claves y consultas SQL básicas.',
 'Puedo explicar qué es una petición HTTP y qué devuelve una API.',
 'He terminado un proyecto propio sin copiar una solución completa.'
];
const platforms = [
 ['CS50P — Harvard','Curso estructurado de Python con clases y conjuntos de problemas.','https://cs50.harvard.edu/python/','Python · Principiante a intermedio'],
 ['Exercism','Ejercicios por lenguaje, conceptos, análisis automático y mentoría comunitaria.','https://exercism.org/tracks','Todos los niveles'],
 ['CodingBat','Problemas cortos de Python y Java para condicionales, cadenas, listas y lógica.','https://codingbat.com/python','Principiante'],
 ['freeCodeCamp','Currículos guiados y proyectos de JavaScript, Python, bases de datos y desarrollo web.','https://www.freecodecamp.org/learn/','Principiante a intermedio'],
 ['Codewars','Retos pequeños de dificultad gradual; compara soluciones después de resolver.','https://www.codewars.com/','Básico sólido en adelante'],
 ['LeetCode','Problemas algorítmicos; empieza por Easy después de estructuras de datos.','https://leetcode.com/problemset/','Después de estructuras de datos'],
 ['Project Euler','Retos de matemáticas y programación.','https://projecteuler.net/','Intermedio'],
 ['SQLBolt','Lecciones interactivas de SQL desde SELECT hasta consultas intermedias.','https://sqlbolt.com/','Bases de datos'],
 ['GitHub Skills','Práctica guiada de GitHub en proyectos reales.','https://skills.github.com/','Desde la Fase 0'],
 ['MDN Learn Web Development','Ruta guiada de HTML, CSS, JavaScript y prácticas de frontend.','https://developer.mozilla.org/en-US/docs/Learn_web_development','Desarrollo web']
];
const books = [
 ['Python Crash Course, 3rd Edition — Eric Matthes','Principiante a intermedio. Explicaciones progresivas y proyectos. Buena elección como texto principal si aprendes mejor construyendo.','https://nostarch.com/python-crash-course-3rd-edition','Python · Libro principal'],
 ['Think Python, 3rd Edition — Allen B. Downey','Principiante a intermedio. Pensamiento computacional y comprensión de conceptos. Tiene versión en línea.','https://allendowney.github.io/ThinkPython/','Python · Conceptos'],
 ['Automate the Boring Stuff with Python, 3rd Edition — Al Sweigart','Automatización aplicada y programas útiles. Úsalo después de los fundamentos para practicar archivos y tareas reales.','https://nostarch.com/AUTOMATE-BORING-STUFF-PYTHON-3RD-EDITION','Python · Proyectos'],
 ['Eloquent JavaScript, 4th Edition — Marijn Haverbeke','Profundiza en JavaScript, el navegador y Node.js.','https://eloquentjavascript.es/','JavaScript · Libro principal'],
 ['The Modern JavaScript Tutorial','Manual de consulta desde fundamentos hasta DOM, eventos, promesas y módulos.','https://es.javascript.info/','JavaScript · Referencia'],
 ['Grokking Algorithms, 2nd Edition — Aditya Bhargava','Algoritmos ilustrados: búsqueda, ordenamiento, recursión, árboles y complejidad.','https://www.manning.com/books/grokking-algorithms-second-edition','Algoritmos · Básico-intermedio'],
 ['The Pragmatic Programmer — Andrew Hunt y David Thomas','Lectura posterior para desarrollar criterio profesional, hábitos y responsabilidad técnica.','https://www.amazon.de/dp/B07VRS84D1/','Ingeniería de software · Intermedio'],
 ['Designing Data-Intensive Applications — Martin Kleppmann','Lectura avanzada sobre almacenamiento, distribución y sistemas de datos. Déjalo para cuando tengas proyectos propios.','https://dataintensive.net/','Arquitectura · Avanzado']
];
const skillshare = [
 ['Coding 101: Python for Beginners','Alvin Wan','Principiante · 2 h 52 min','Repasar variables, tipos, funciones, colecciones y control de flujo. Incluye mini proyectos como un conversor de moneda y un generador de contraseñas.','https://www.skillshare.com/en/classes/coding-101-python-for-beginners/973997848'],
 ['Learn How to Learn Coding Faster: Object-Oriented Programming in Python','Alvin Wan','Intermedio · 1 h 29 min','Refuerza clases, instancias, abstracción, herencia y composición mediante simulaciones. Las valoraciones visibles en la guía tenían una muestra pequeña: úsalas como señal orientativa.','https://www.skillshare.com/en/classes/learn-how-to-learn-coding-faster-object-oriented-programming-in-python/563255574'],
 ['Launch A Rocket: Learn JavaScript Basics The Fun Way!','Rich Armstrong','Principiante · 2 h 21 min','Introducción visual a variables, funciones, condicionales, eventos y relación entre HTML, CSS y JavaScript. No sustituye una ruta completa de JavaScript moderno.','https://www.skillshare.com/en/classes/launch-a-rocket-learn-javascript-basics-the-fun-way/640346588'],
 ['SQL 101: Databases for Beginners','Alvin Wan','Principiante · 46 min','Introducción al diseño de bases de datos y consultas SQL mediante pequeños casos prácticos.','https://www.skillshare.com/en/classes/sql-101-databases-for-beginners/504526778'],
 ['Productivity Masterclass: Principles and Tools to Boost Your Productivity','Ali Abdaal','Organización y estudio','Úsala para probar un sistema sencillo de trabajo y reducir la multitarea. Conserva solo las técnicas que te ayuden.','https://www.skillshare.com/en/classes/productivity-masterclass-principles-and-tools-to-boost-your-productivity/647318269'],
 ['Real Productivity: How to Build Habits That Last','Thomas Frank','Hábitos de estudio','Ideas para fijar metas realistas, crear seguimiento y retomar el plan tras una semana difícil.','https://www.skillshare.com/en/classes/real-productivity-how-to-build-habits-that-last/1744818959'],
 ['Notion Masterclass: Maximise Your Productivity & Organisation','Ali Abdaal','Organización · Opcional','Aprende páginas, bases de datos y un tablero para organizar materias, entregas, ejercicios y proyectos. No inviertas más tiempo organizando que programando.','https://www.skillshare.com/en/classes/notion-masterclass-maximise-your-productivity-and-organisation/1533502361']
];
const languages = [
 ['Go — de fundamentos a servicios','A Tour of Go → sintaxis y tipos → slices y maps → paquetes y módulos → structs e interfaces → errores y pruebas → concurrencia → JSON y HTTP.','https://go.dev/tour/','https://quii.gitbook.io/learn-go-with-tests/'],
 ['Rust — de ownership a programas robustos','Cargo → fundamentos → ownership y borrowing → Option y Result → traits y módulos → pruebas → herramienta de consola.','https://doc.rust-lang.org/book/','https://rustlings.rust-lang.org/']
];
const specializations = [
 ['Frontend','HTML → CSS → JavaScript → DOM/eventos → APIs → TypeScript → framework.','https://roadmap.sh/frontend'],
 ['Backend / Full Stack','Lenguaje → terminal/Git → HTTP/JSON → SQL → API REST → seguridad → pruebas y despliegue.','https://roadmap.sh/backend'],
 ['Datos e IA','Python → estadística y álgebra lineal → NumPy/Pandas → visualización → ML básico y evaluación.','https://roadmap.sh/ai-data-scientist'],
 ['Ciberseguridad defensiva','Linux → redes y HTTP → fundamentos de seguridad → programación segura → análisis de logs y controles.','https://roadmap.sh/cyber-security'],
 ['Sistemas y bajo nivel','C/C++ o Rust → memoria → procesos/concurrencia → redes y rendimiento.','https://roadmap.sh/cpp'],
 ['DevOps / infraestructura','Linux → Git → redes → automatización → contenedores → CI/CD → monitoreo.','https://roadmap.sh/devops']
];
let persistence;
let profilePanel;
let state;
let currentFilter='todos';
let storageNotice;
let saveFailure = null;

function showStorageNotice(message) {
  if (!message) saveFailure = null;
  if (storageNotice.textContent === message) return;
  storageNotice.hidden = !message;
  storageNotice.textContent = message;
}

function saveState() {
  const result = persistence.saveState(state);
  updateProgress();
  if (result.ok) {
    showStorageNotice('');
  } else {
    const reason = result.reason === 'blocked' && saveFailure === 'changed' ? 'changed' : result.reason;
    const warning = 'Los cambios están solo en memoria. Usa Exportar antes de recargar o cerrar.';
    if (reason === 'changed') {
      showStorageNotice('Otra pestaña modificó el avance guardado. ' + warning);
    } else if (reason !== 'blocked' || !storageNotice.textContent) {
      showStorageNotice(warning);
    }
    if (saveFailure !== reason) toast(reason === 'changed' ? 'Conflicto entre pestañas. ' + warning : warning, 6000);
    saveFailure = reason;
  }
  document.getElementById('notesStatus').textContent = result.ok
    ? 'Guardado automáticamente.' : 'Solo en esta sesión. Usa Exportar para conservar tus cambios.';
  document.getElementById('profilePersistence').textContent = result.ok ? '' :
    'Cambios solo en memoria. Usa Exportar antes de recargar o cerrar.';
  return result.ok;
}
function checked(key){return !!state.checks[key]}
function checkBox(key,label,extra=''){return `<label class="checkline"><input type="checkbox" data-key="${key}" ${checked(key)?'checked':''}><span>${label}</span>${extra}</label>`}
function phaseCompletion(p){return p.criteria.every((_,i)=>checked(`p${p.id}_c${i}`))&&checked(`p${p.id}_project`)&&state.quizPassed[p.id]===true}
function phaseTaskCount(p){return p.topics.length+p.criteria.length+1}
function phaseTaskDone(p){let n=0;p.topics.forEach((_,i)=>{if(checked(`p${p.id}_t${i}`))n++});p.criteria.forEach((_,i)=>{if(checked(`p${p.id}_c${i}`))n++});if(checked(`p${p.id}_project`))n++;return n}
function updateProgress(){
 let total=0,done=0;phases.forEach(p=>{total+=phaseTaskCount(p);done+=phaseTaskDone(p)});weeks.forEach((_,i)=>{total++;if(checked(`w${i}`))done++});exercises.forEach((_,i)=>{total++;if(checked(`e${i}`))done++});
 const pct=total?Math.round(done/total*100):0;const pc=phases.filter(phaseCompletion).length;const ec=exercises.filter((_,i)=>checked(`e${i}`)).length;const wc=weeks.filter((_,i)=>checked(`w${i}`)).length;
 document.getElementById('statPercent').textContent=pct+'%';document.getElementById('statPhases').textContent=pc+'/8';document.getElementById('statExercises').textContent=ec+'/26';document.getElementById('statWeeks').textContent=wc+'/12';document.getElementById('sidePercent').textContent=pct+'%';document.getElementById('sideBar').style.width=pct+'%';document.getElementById('sideProgressText').textContent=`${done} de ${total} pequeñas tareas marcadas`;
 document.querySelectorAll('.phase').forEach(el=>{let id=Number(el.dataset.phase);let p=phases[id];let n=phaseTaskDone(p);let all=phaseTaskCount(p);let label=phaseCompletion(p)?'Completada':n?`En progreso · ${Math.round(n/all*100)}%`:'Pendiente';const s=el.querySelector('.phase-state b');if(s)s.textContent=label;el.classList.toggle('done',phaseCompletion(p));const prog=el.querySelector('.phase-progress');if(prog)prog.textContent=`${n}/${all} tareas`});
 document.getElementById('weeksSummary').textContent=`${wc} de 12 semanas completadas`;document.getElementById('exerciseSummary').textContent=`${ec} de 26 completados`;
 const firstIncomplete=phases.find(p=>!phaseCompletion(p));
 document.getElementById('pathStrip').innerHTML=phases.map(p=>`<button class="path-node ${phaseCompletion(p)?'done':''} ${firstIncomplete && firstIncomplete.id === p.id ? 'current' : ''}" data-phase-jump="${p.id}"><span class="n">FASE ${p.id}</span><strong>${p.title.replace(' y el flujo de trabajo','').replace(' y pensamiento algorítmico','')}</strong><small>${phaseCompletion(p)?'✓ Completada':p.duration}</small></button>`).join('');
 if(firstIncomplete){document.getElementById('nextTitle').textContent=`Fase ${firstIncomplete.id}: ${firstIncomplete.title}`;document.getElementById('nextDescription').textContent=firstIncomplete.objective;document.getElementById('nextButton').textContent='Continuar esta fase →';document.getElementById('nextButton').dataset.phaseJump=firstIncomplete.id;document.getElementById('nextButton').dataset.goto='roadmap';}else{document.getElementById('nextTitle').textContent='¡Terminaste la ruta principal!';document.getElementById('nextDescription').textContent='Ahora puedes elegir una especialización y construir un proyecto para tu portafolio.';document.getElementById('nextButton').textContent='Explorar especializaciones →';document.getElementById('nextButton').dataset.goto='recursos';delete document.getElementById('nextButton').dataset.phaseJump;}
}
function renderPhases(){document.getElementById('phaseList').innerHTML=phases.map(p=>{
 let topicChecks=p.topics.map((x,i)=>checkBox(`p${p.id}_t${i}`,x)).join('');let criteria=p.criteria.map((x,i)=>checkBox(`p${p.id}_c${i}`,x)).join('');
 let qs=p.questions.map((q,qi)=>`<div class="quiz-question" data-q="${qi}"><div class="quiz-q">${qi+1}. ${q.q}</div>${q.options.map((op,oi)=>`<label class="quiz-option"><input type="radio" name="q_${p.id}_${qi}" value="${oi}"><span>${op}</span></label>`).join('')}<div class="quiz-feedback" id="fb_${p.id}_${qi}"></div></div>`).join('');
 return `<details class="phase" data-phase="${p.id}" ${p.id===0?'open':''}><summary><div class="phase-num">${p.id}</div><div class="phase-title"><strong>${p.title}</strong><small>${p.duration} · ${p.objective}</small></div><div class="phase-state"><b>${phaseCompletion(p)?'Completada':'Pendiente'}</b><span class="phase-progress">${phaseTaskDone(p)}/${phaseTaskCount(p)} tareas</span></div></summary><div class="phase-body"><div><div class="objective"><b>Objetivo</b>${p.objective}</div><h4>Qué estudiar, en orden</h4><div class="check-group">${topicChecks}</div><div class="project-box"><b>Proyecto de validación</b><p>${p.project}</p><div style="margin-top:10px">${checkBox(`p${p.id}_project`,'He terminado y puedo explicar este proyecto.')}</div></div></div><div><h4>Práctica mínima</h4><ul>${p.practice.map(x=>`<li>${x}</li>`).join('')}</ul><div style="margin-top:18px"><h4>Antes de avanzar, comprueba que puedes…</h4><div class="check-group">${criteria}</div></div><div class="quiz"><div class="quiz-head"><b style="font-size:12px">Comprueba lo aprendido</b><span class="tiny muted">3 preguntas</span></div><p class="tiny muted" style="margin:4px 0 8px">Responde sin consultar las notas. Necesitas al menos 2 respuestas correctas.</p>${qs}<div class="quiz-actions"><button class="btn primary" data-quiz-submit="${p.id}">Comprobar respuestas</button><span class="quiz-score" id="quizScore_${p.id}">Aún no completado</span></div></div></div><div class="phase-footer"><span class="hint">Para cerrar la fase: marca los criterios, termina el proyecto y aprueba el quiz. Puedes continuar estudiando otras fases aunque esta siga pendiente.</span><button class="btn" data-phase-finish="${p.id}">${phaseCompletion(p)?'✓ Fase completada':'Marcar fase completada'}</button></div></div></details>`
 }).join('');
 for (const phase of phases) {
   const score = state.quizScores[phase.id];
   const label = document.getElementById('quizScore_' + phase.id);
   if (state.quizPassed[phase.id]) {
     label.textContent = '✓ Quiz aprobado · ' + score + '/3';
   } else if (score !== undefined) {
     label.textContent = score + '/3 · Repasa y vuelve a intentarlo';
   }
 }
}
function renderWeeks(){document.getElementById('weekGrid').innerHTML=weeks.map((w,i)=>`<div class="week-card"><div class="week-top"><span class="week-number">SEMANA ${i+1}</span><span class="tiny muted">${checked(`w${i}`)?'✓ Lista':'Pendiente'}</span></div><h3>${w[0]}</h3><p><b>Entregable:</b> ${w[1]}</p>${checkBox(`w${i}`,'He terminado el entregable de esta semana.')}</div>`).join('')}
function renderExercises(){let search=document.getElementById('exerciseSearch').value.toLowerCase();let found=exercises.map((e,i)=>({...{name:e[0],desc:e[1],level:e[2],i}})).filter(e=>(currentFilter==='todos'||e.level===currentFilter)&&(e.name+' '+e.desc+' '+e.level).toLowerCase().includes(search));let html='';['Principiante','Básico sólido','Intermedio','Proyecto'].forEach(level=>{let group=found.filter(e=>e.level===level);if(!group.length)return;html+=`<div class="level-label">${level} · ${group.length} ejercicios</div><div class="exercise-grid">${group.map(e=>`<label class="exercise ${checked(`e${e.i}`)?'done':''}"><input type="checkbox" data-key="e${e.i}" ${checked(`e${e.i}`)?'checked':''}><span><strong>${e.i+1}. ${e.name}</strong><small>${e.desc}</small></span></label>`).join('')}</div>`});document.getElementById('exerciseList').innerHTML=html||'<div class="empty">No encontré ejercicios con ese filtro.</div>'}
function renderDiagnosis(){document.getElementById('diagList').innerHTML=diagnostics.map((d,i)=>`<div class="diag-row"><p><b>${i+1}.</b> ${d}</p><select data-diag="${i}" aria-label="Tu nivel en: ${d}"><option value="">Seleccionar…</option><option value="si" ${state.diagnosis[i]==='si'?'selected':''}>Sí</option><option value="medio" ${state.diagnosis[i]==='medio'?'selected':''}>A medias</option><option value="no" ${state.diagnosis[i]==='no'?'selected':''}>Todavía no</option></select></div>`).join('')}
function showDiagnosis(){let vals=diagnostics.map((_,i)=>state.diagnosis[i]||'');let unanswered=vals.filter(v=>!v).length;if(unanswered){toast(`Te faltan ${unanswered} respuestas. Puedes completar el diagnóstico cuando quieras.`);return}let firstSix=vals.slice(0,6);let weak=firstSix.filter(v=>v==='no').length;let partial=firstSix.filter(v=>v==='medio').length;let title,body,action;if(weak>=2||weak+partial>=4){title='Empieza por las fases 0 y 1';body='Tus respuestas indican que vale la pena reforzar el entorno, la lógica y los fundamentos antes de entrar en estructuras o frameworks. No es retroceder: es construir una base que te ahorre problemas después.';action='Abrir la Fase 0';}else if(weak+partial>=2){title='Empieza por la Fase 1 y repasa según necesidad';body='Ya tienes una parte de los fundamentos. Practica pensamiento algorítmico y funciones; vuelve a la Fase 0 si Git o la terminal todavía te cuestan.';action='Abrir la Fase 1';}else{title='Puedes comenzar por la Fase 2';body='Los primeros fundamentos parecen estar bastante firmes. Revisa de todos modos la Fase 1 con ejercicios; después avanza a estructuras de datos y algoritmos.';action='Abrir la Fase 2';}let later=vals.slice(6).filter(v=>v==='no'||v==='medio').length;document.getElementById('diagResult').innerHTML=`<div class="eyebrow">Tu recomendación</div><h2>${title}</h2><p class="muted small">${body}</p><p class="small"><b>${later} de los últimos 6 temas</b> necesitan práctica o repaso. Tenlos presentes cuando llegues a modularidad, bases de datos y APIs.</p><button class="btn primary" id="diagGo">${action} →</button>`;document.getElementById('diagResult').classList.add('show');document.getElementById('diagGo').addEventListener('click',()=>{let ph=(weak>=2||weak+partial>=4)?0:(weak+partial>=2)?1:2;showView('roadmap');setTimeout(()=>{let d=document.querySelector(`.phase[data-phase="${ph}"]`);d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'})},80)});saveState();}
function renderResources(){
 document.getElementById('platforms').innerHTML=platforms.map(x=>`<div class="resource-card"><h3>${x[0]}</h3><p>${x[1]}</p><span class="tiny muted">${x[3]}</span><div style="margin-top:10px"><a class="btn" href="${x[2]}" target="_blank" rel="noopener">Abrir recurso ↗</a></div></div>`).join('');
 document.getElementById('books').innerHTML=books.map(x=>`<div class="resource-card"><h3>${x[0]}</h3><p>${x[1]}</p><div class="tiny" style="margin-bottom:9px;color:var(--purple)">${x[3]}</div><a class="btn" href="${x[2]}" target="_blank" rel="noopener">Ver libro / recurso ↗</a></div>`).join('') + `<details class="resource-details" style="grid-column:1/-1"><summary>Lecturas extra para una etapa posterior</summary><div class="resource-list" style="margin-top:12px"><div class="resource-item"><strong>Python avanzado</strong><p>Fluent Python — Luciano Ramalho; Serious Python — Julien Danjou; Impractical Python Projects — Lee Vaughan. Para después de dominar funciones, colecciones, módulos y pruebas.</p></div><div class="resource-item"><strong>Algoritmos y matemáticas</strong><p>Algorithms Illuminated, partes 1–4; A Common-Sense Guide to Data Structures and Algorithms; Naked Statistics. Para profundizar en eficiencia, estructuras y estadística.</p></div><div class="resource-item"><strong>Ingeniería y arquitectura</strong><p>Modern Software Engineering — David Farley; Code That Fits in Your Head — Mark Seemann; Designing Data-Intensive Applications — Martin Kleppmann; Continuous Delivery; Accelerate. Déjalos para cuando tengas proyectos que permitan conectar sus ideas con problemas reales.</p></div><div class="resource-item"><strong>Estudio y habilidades profesionales</strong><p>Make It Stick; The Study Skills Handbook; Learn to Code by Solving Problems; Soft Skills: The Software Developer’s Life Manual; Getting Things Done. Son lecturas complementarias, no requisitos para avanzar en programación.</p></div></div></details>`;
 document.getElementById('skillshare').innerHTML=skillshare.map((x,i)=>`<div class="resource-item"><div style="display:flex;justify-content:space-between;gap:8px;align-items:start"><strong>${i+1}. ${x[0]}</strong><span class="tiny muted">${x[2]}</span></div><div class="meta">${x[1]}</div><p>${x[3]}</p><div style="margin-top:8px"><a class="btn" href="${x[4]}" target="_blank" rel="noopener">Ver clase en Skillshare ↗</a></div></div>`).join('');
 document.getElementById('otherLanguages').innerHTML=languages.map(x=>`<div class="resource-card"><h3>${x[0]}</h3><p>${x[1]}</p><div class="resource-links"><a href="${x[2]}" target="_blank" rel="noopener">Libro / guía inicial ↗</a><a href="${x[3]}" target="_blank" rel="noopener">Ejercicios ↗</a></div></div>`).join('');
 document.getElementById('specializations').innerHTML=specializations.map(x=>`<div class="resource-card"><h3>${x[0]}</h3><p>${x[1]}</p><a href="${x[2]}" target="_blank" rel="noopener">Explorar roadmap ↗</a></div>`).join('');
}
function showView(name){document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===`view-${name}`));document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===name));document.getElementById('crumbName').textContent=({inicio:'INICIO',roadmap:'ROADMAP',semanas:'PLAN DE 12 SEMANAS',ejercicios:'EJERCICIOS',diagnostico:'DIAGNÓSTICO',recursos:'RECURSOS'})[name]||name.toUpperCase();window.scrollTo({top:0,behavior:'smooth'});}
function toast(msg, duration = 2400){let t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.classList.remove('show'),duration)}
function runQuiz(id){let p=phases[id],score=0,complete=true;p.questions.forEach((q,qi)=>{let chosen=document.querySelector(`input[name="q_${id}_${qi}"]:checked`);let fb=document.getElementById(`fb_${id}_${qi}`);if(!chosen){complete=false;fb.className='quiz-feedback show wrong';fb.textContent='Selecciona una respuesta para esta pregunta.';return}let ok=Number(chosen.value)===q.a;if(ok)score++;fb.className='quiz-feedback show '+(ok?'correct':'wrong');fb.textContent=(ok?'Correcto. ':'No exactamente. ')+q.why});if(!complete){toast('Responde las tres preguntas para comprobar el quiz.');return}let passed=score>=2;state.quizScores[id]=score;state.quizPassed[id]=passed;const saved=saveState();document.getElementById(`quizScore_${id}`).textContent=passed?`✓ Quiz aprobado · ${score}/3`:`${score}/3 · Repasa y vuelve a intentarlo`;renderPhaseStatus();if(saved)toast(passed?'¡Bien! Has aprobado el quiz.':'Repasa las explicaciones e inténtalo otra vez.');}
function renderPhaseStatus(){document.querySelectorAll('.phase').forEach(el=>{let id=Number(el.dataset.phase);let p=phases[id];el.classList.toggle('done',phaseCompletion(p));let b=el.querySelector('.phase-state b');if(b)b.textContent=phaseCompletion(p)?'Completada':phaseTaskDone(p)?'En progreso':'Pendiente';let pg=el.querySelector('.phase-progress');if(pg)pg.textContent=`${phaseTaskDone(p)}/${phaseTaskCount(p)} tareas`;let btn=el.querySelector('[data-phase-finish]');if(btn)btn.textContent=phaseCompletion(p)?'✓ Fase completada':'Marcar fase completada';});updateProgress();}
function finishPhase(id){let p=phases[id];let missing=[];if(!p.criteria.every((_,i)=>checked(`p${id}_c${i}`)))missing.push('marcar todos los criterios');if(!checked(`p${id}_project`))missing.push('terminar el proyecto');if(!state.quizPassed[id])missing.push('aprobar el quiz (mínimo 2/3)');if(missing.length){toast('Antes de cerrar la fase, falta: '+missing.join(', ')+'.');return}toast('¡Fase completada!');renderPhaseStatus();}

function downloadProgress(progress, storage, notify) {
  let url;
  try {
    const json = storage.exportState(progress);
    url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mi-avance-roadmap-programacion.json';
    link.click();
  } catch {
    notify('No se pudo generar o descargar el respaldo. Tu avance sigue en esta sesión. Mantén la pestaña abierta y vuelve a intentar.', 6000);
    return;
  } finally {
    if (url) setTimeout(() => URL.revokeObjectURL(url), 0);
  }
  notify('Copia de tu avance descargada.');
}

async function confirmReplacement(action, review, stillCurrent) {
  const importing = action === 'import';
  if (importing && !review.hasStored && !review.changed && !review.protected && !saveFailure) return stillCurrent();
  const warnings = [];
  if (review.changed) warnings.push('El avance guardado cambió desde otra pestaña.');
  if (review.protection === 'version') warnings.push('La copia guardada está protegida porque pertenece a una versión incompatible.');
  else if (review.protection === 'invalid') warnings.push('La copia guardada está protegida porque no se pudo interpretar.');
  else if (review.protected) warnings.push('El guardado automático de esta pestaña está protegido.');
  if (review.changed || saveFailure) warnings.push('Para conservar los cambios que solo están en memoria, cancela y usa Exportar antes de recargar o continuar.');
  warnings.push(importing ? '¿Reemplazar el avance actual por el respaldo seleccionado?' :
    '¿Borrar todo el avance de esta sesión y su copia guardada? Esta acción no se puede deshacer.');
  if (!confirm(warnings.join('\n\n'))) return false;
  // El diálogo nativo detiene esta pestaña. Deja procesar las notificaciones
  // del navegador antes de volver a leer la clave y aplicar la decisión.
  await new Promise(resolve => setTimeout(resolve, 0));
  return stillCurrent();
}

function reportReplacementFailure(result) {
  if (result.reason === 'cancelled') return;
  if (result.reason === 'changed') {
    const message = 'El avance cambió después de la confirmación. Revisa la copia más reciente y vuelve a iniciar la operación. Exporta los cambios en memoria antes de recargar.';
    showStorageNotice(message);
    toast(message, 6000);
    return;
  }
  const messages = {
    read: 'No se pudo comprobar el avance guardado.',
    write: 'No se pudo guardar el respaldo.',
    remove: 'No se pudo reiniciar el almacenamiento.',
    version: 'La versión del respaldo es incompatible.',
    invalid: 'El formato del respaldo no es válido.'
  };
  toast(messages[result.reason] + ' Tu avance anterior se conserva.');
}

function renderAll() {
  profilePanel.reset();
  document.getElementById('profilePersistence').textContent = '';
  renderPhases();
  renderWeeks();
  renderExercises();
  renderDiagnosis();
  document.getElementById('diagResult').classList.remove('show');
  renderResources();
  document.getElementById('notes').value = state.notes;
  document.getElementById('notesStatus').textContent = 'Se guarda automáticamente en este navegador.';
  updateProgress();
}

function startRoadmapApp(storage) {
  persistence = storage.createStorage();
  const loaded = persistence.loadState();
  state = loaded.state;
  profilePanel = window.RoadmapApp.profile.mount(document.getElementById('profilePanel'), () => state, saveState);
  storageNotice = document.createElement('p');
  storageNotice.className = 'callout amber';
  storageNotice.setAttribute('role', 'status');
  storageNotice.hidden = true;
  document.querySelector('.topbar').after(storageNotice);

  // Navigation and delegated interactions
  document.addEventListener('click',e=>{
   const nav=e.target.closest('[data-view]');if(nav){showView(nav.dataset.view);return}
   const go=e.target.closest('[data-goto]');if(go){showView(go.dataset.goto);if(go.dataset.phaseJump!==undefined)setTimeout(()=>{let el=document.querySelector(`.phase[data-phase="${go.dataset.phaseJump}"]`);if(el){el.open=true;el.scrollIntoView({behavior:'smooth',block:'start'})}},120);return}
   const jump=e.target.closest('[data-phase-jump]');if(jump){showView('roadmap');setTimeout(()=>{let el=document.querySelector(`.phase[data-phase="${jump.dataset.phaseJump}"]`);if(el){el.open=true;el.scrollIntoView({behavior:'smooth',block:'start'})}},120);return}
   const quiz=e.target.closest('[data-quiz-submit]');if(quiz){runQuiz(Number(quiz.dataset.quizSubmit));return}
   const finish=e.target.closest('[data-phase-finish]');if(finish){finishPhase(Number(finish.dataset.phaseFinish));return}
   const filter=e.target.closest('[data-filter]');if(filter){currentFilter=filter.dataset.filter;document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('active',b===filter));renderExercises();return}
  });
  document.addEventListener('change',e=>{
   if(e.target.matches('[data-key]')){state.checks[e.target.dataset.key]=e.target.checked;saveState();if(e.target.closest('.exercise')){e.target.closest('.exercise').classList.toggle('done',e.target.checked)}renderPhaseStatus();}
   if(e.target.matches('[data-diag]')){state.diagnosis[e.target.dataset.diag]=e.target.value;saveState();}
  });
  document.getElementById('exerciseSearch').addEventListener('input',renderExercises);
  document.getElementById('diagSubmit').addEventListener('click',showDiagnosis);
  document.getElementById('diagClear').addEventListener('click',()=>{state.diagnosis={};document.querySelectorAll('[data-diag]').forEach(s=>s.value='');document.getElementById('diagResult').classList.remove('show');if(saveState())toast('Diagnóstico reiniciado.');});
  document.getElementById('notes').addEventListener('input', event => {
    state.notes = event.target.value;
    saveState();
  });

  document.getElementById('exportBtn').addEventListener('click', () => downloadProgress(state, storage, toast));

  const importFile = document.getElementById('importFile');
  document.getElementById('importBtn').addEventListener('click', () => importFile.click());
  let importRequest = 0;
  importFile.addEventListener('change', async () => {
    const request = ++importRequest;
    const file = importFile.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (request !== importRequest) return;
      const result = await persistence.importState(text, review =>
        confirmReplacement('import', review, () => request === importRequest));
      if (!result.ok) {
        reportReplacementFailure(result);
        return;
      }
      state = result.state;
      showStorageNotice('');
      renderAll();
      toast('Tu avance se restauró correctamente.');
    } catch {
      if (request === importRequest) toast('No se pudo leer el archivo. Tu avance anterior se conserva.');
    } finally {
      if (request === importRequest) importFile.value = '';
    }
  });

  document.getElementById('resetBtn').addEventListener('click', async () => {
    const request = ++importRequest;
    importFile.value = '';
    const result = await persistence.resetState(review =>
      confirmReplacement('reset', review, () => request === importRequest));
    if (!result.ok) {
      reportReplacementFailure(result);
      return;
    }
    state = result.state;
    showStorageNotice('');
    renderAll();
    toast('Se reinició tu progreso.');
  });

  renderAll();
  if (!loaded.ok) {
    const messages = {
      read: 'No se pudo acceder al almacenamiento del navegador.',
      invalid: 'No se pudo leer el avance guardado. Se conserva el contenido original.',
      version: 'El avance guardado pertenece a una versión incompatible. Se conserva el contenido original.'
    };
    showStorageNotice(messages[loaded.reason] + ' Los cambios quedan solo en memoria. Usa Exportar para conservarlos. Para reactivar el guardado, importa un respaldo válido o confirma Reiniciar.');
    document.getElementById('notesStatus').textContent = 'Solo en esta sesión. Usa Exportar para conservar tus cambios.';
  }
}

// Node puede comprobar los catálogos reales sin iniciar la interfaz ni abrir almacenamiento.
if (typeof document !== 'undefined') {
  startRoadmapApp(window.RoadmapApp.storage);
} else if (typeof module !== 'undefined' && module.exports) {
  module.exports = { phases, weeks, exercises, diagnostics, downloadProgress };
}
