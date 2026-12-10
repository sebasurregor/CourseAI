# Estado del desarrollo de RoadCode

## Macrofase 01 · Academia multilenguaje y Summit Motion

Fuente de verdad para el estado de implementación y verificación. El repositorio oficial es [CourseAI](https://github.com/sebasurregor/CourseAI). La macrofase parte de `main` en `74f5da5`. Los cambios se entregan en el árbol local. El [brief de producto](MASTER_PRODUCT_BRIEF.md) recoge los criterios vigentes y el [roadmap](DEVELOPMENT_ROADMAP.md) ordena el trabajo futuro.

| Área | Disponible |
| --- | --- |
| Aprender | 105 lecciones de ocho pasos en las cinco rutas. Cada mundo conserva su ilustración, progreso y acceso a su proyecto. |
| Laboratorio | 239 talleres originales. Hay 50 actividades externas con 47 problemas de origen. |
| Evaluación | 120 preguntas de diagnóstico en diez competencias y cinco afirmaciones de cierre. Las lecciones distinguen comprensión, predicción y práctica. El Reviewer combina resultados, análisis estático de Python y orientación del modelo. Python y JavaScript tienen evidencia formativa del navegador. SQL dispone de verificación en el servidor. |
| Inicio y Perfil | Reanudación de la última lección incompleta, progreso por lenguaje, 14 insignias y preferencia de movimiento. |
| Cuenta | Autenticación y sincronización con control de revisión probadas en local. Neon, SMTP real e IA remota requieren aprobación separada. |

### Rutas y proyectos

| Lenguaje | Lecciones | Talleres | Casos del catálogo | Proyecto |
| --- | ---: | ---: | ---: | --- |
| Python | 34 | 81 | 290 | Gestor de tareas con aceptación en Pyodide |
| JavaScript | 24 | 56 | 177 | Bandeja de tareas con lógica ejecutada y formulario declarativo |
| SQL | 18 | 44 | 132 | Informe de préstamos, ausencias e integridad sobre tres bases sintéticas |
| Go | 14 | 28 | 84 | Resumen de lecturas JSON con pruebas locales |
| Rust | 15 | 30 | 90 | Auditor de lecturas con ownership, validación y desbordamiento |

Los nuevos catálogos componen datos para el mismo motor y Laboratorio. JavaScript ejecuta lógica síncrona en un Worker sin DOM ni red. Las actividades de interfaz y HTTP identifican sus datos simulados. El ejemplo real de promesas y los módulos ES se prueban mediante las instrucciones locales de la lección. Las demostraciones web ejecutan código de la academia y muestran la relación entre evento, regla y vista.

SQL verifica resultados en SQLite efímero. La política se aplica tanto a los datos editables de cada caso como a la consulta. Los talleres incluyen escrituras, ventanas y transacciones. Los parámetros enlazados se estudian con documentación y una práctica local de controlador. Las lecciones indican las diferencias con PostgreSQL cuando afectan la consulta.

Go y Rust usan su compilador local. El Laboratorio registra la comparación de salidas por borrador. El Reviewer no atribuye verificación del servidor ni análisis estático a esos registros. Las recomendaciones para los cinco lenguajes usan el orden curricular y el contexto de la actividad.

Inicio reanuda la lección más reciente. El plan propone el siguiente tema según el idioma prioritario, las competencias observadas en el banco de 120 preguntas, el nivel declarado y el presupuesto semanal. Las recomendaciones permiten explorar y no conceden evidencias. El contrato v4 conserva su conjunto de idiomas de perfil. La propuesta para SQL figura en el [roadmap](DEVELOPMENT_ROADMAP.md).

Summit Motion centraliza tokens y transiciones para controles, mapas, lecciones, perfil y evaluación. Los avances y selecciones usan señales visuales persistentes. El editor y la terminal se mantienen fijos al escribir. [Sistema de movimiento](design/MOTION_SYSTEM.md)

### Cima · Gestor de tareas

La unidad 7 enlaza seis lecciones con requisitos y casos de aceptación, capas de aplicación, validación y errores, refactorización, pruebas unitarias y de integración y entrega reproducible. Cada una ofrece dos escenarios ejecutables, un taller guiado y un reto independiente. El laboratorio añade una séptima evidencia de proyecto que se obtiene al ejecutar el gestor completo.

El estudiante construye un programa Python de un solo archivo. El modelo es una lista de fichas con título único y estado booleano. Una función atiende las órdenes y un adaptador lee o escribe JSON. La guía del proyecto incluye el protocolo de consola y un ejemplo reproducible. El estudiante puede conservar la solución funcional o encapsular el estado en una clase si aporta valor. Debe justificar esa elección, escribir sus pruebas y explicar cómo repetir la entrega.

La evaluación importa el borrador actual en el Worker y ejecuta ocho sesiones de aceptación sobre datos sintéticos. El cliente evalúa altas y cierres, lee el JSON de disco, descarta el estado en memoria y prepara documentos externos válidos, corruptos y parcialmente inválidos. Una carga rechazada debe preservar el modelo anterior. La consola normal ejecuta el mismo programa desde su punto de entrada. El archivo virtual dura una ejecución. El borrador y la evidencia de casos usan v4. Cambiar el borrador invalida la acreditación hasta volver a comprobarlo. La calidad de la arquitectura, las pruebas propias y la guía requieren revisión humana.

| Tramo de Python | Evidencia que puede producir el estudiante |
| --- | --- |
| Valle → Bosque | Seguir una ruta, interpretar un cambio de versión y convertir una regla en funciones, decisiones y ciclos. |
| Ríos → Cañón | Organizar registros en colecciones, separar operaciones, validar errores y recuperar datos desde JSON o CSV. |
| Ciudad → Cima | Modelar estado y responsabilidades, formular criterios de aceptación y demostrar el comportamiento del programa integrado. |

El alcance es introductorio e intermedio. HTTP, diseño de APIs, autenticación, despliegue y acceso SQL desde Python quedan para una ampliación. Las lecciones de SQL enseñan consultas por separado. El mapa, las recomendaciones y el tiempo estimado se derivan del catálogo. Se presupuestan 60 minutos orientativos adicionales para ensamblar y probar el gestor.

### Ciudad

El proyecto de biblioteca conecta seis hitos con doce talleres. El recorrido comienza creando instancias y termina probando la colaboración entre ejemplar y servicio de préstamos. Entre ambos se practican constructores y estado, propiedades e invariantes, composición frente a herencia, funciones puras y un adaptador JSON separado de la regla de disponibilidad. Cada visualización ofrece dos escenarios ejecutables con Pyodide.

El panel del proyecto cuenta los retos cuyos casos se superaron con el borrador actual. Registrar la entrega requiere las seis evidencias. El estudiante puede integrar sus reglas en un único programa. El resultado de los casos es formativo y la integración final es declarada. La presencia de una clase por sí sola no acredita la calidad del diseño.

### Cañón

La secuencia parte de las funciones y colecciones de Bosque y Ríos. Cada lección incorpora un ejemplo ejecutable, comparación visual, predicción, lectura y dos talleres.

| Lección | Práctica guiada | Reto independiente |
| --- | --- | --- |
| Imports y organización | Diagonal de un panel | Preparar un envío |
| Archivos de texto | Una nota de campo | Resumir una bitácora |
| JSON y CSV | Recuperar tareas de JSON | Sumar gastos por categoría |
| Excepciones y depuración | Recuperarse de una lectura inválida | Diagnosticar una división |
| Pruebas y casos límite | Leer un resultado de prueba | Encontrar el primer contraejemplo |

El proyecto histórico de la unidad sigue siendo el gestor de tareas. Los talleres trabajan sus responsabilidades por separado. Cada ejecución de Pyodide usa un Worker nuevo y archivos virtuales efímeros. La biblioteca estándar incluida permite usar `open`, `pathlib`, `json` y `csv`. Los casos de salida por sí solos no acreditan que una solución estudiantil haya abierto el archivo solicitado.

### Biblioteca y privacidad

LIBRARY_DB no tenía un valor explícito. Se instaló una copia consistente del índice temporal en la ubicación privada predeterminada de la aplicación. SQLite confirmó su integridad. La copia contiene 234 documentos y permite verificar las 103 citas bibliográficas, incluidas ocho nuevas. El indexador puede tomar metadatos de un inventario privado opcional junto al índice o mediante LIBRARY_INVENTORY. La comprobación incremental reconoció el ejemplar sin reindexarlo.

En las 14 revisiones alcanzables por las referencias locales se revisaron nombres, firmas de archivo y patrones de credenciales en 647 blobs distintos. Se distinguieron las cadenas de ejemplo de credenciales reales. La comprobación focalizada no detectó claves utilizables, libros redistribuidos ni un índice SQLite. Se identificaron PDF históricos de recorridos de diseño y un ZIP de respaldo del proyecto en una referencia local distinta de main. El ZIP del runtime corresponde a la biblioteca estándar de Python. Pyodide y Devicon incluyen su licencia, y los dos iconos PNG llevan atribución visible a Icons8. Esta comprobación no acredita individualmente los derechos de todos los recursos gráficos.

**Privacidad bibliográfica.** Se comprobó que la copia privada coincide byte por byte con el inventario versionado, que el indexador la utiliza y que Biblioteca devuelve resultados reales. El archivo se retiró del índice de Git y del árbol local público. La exclusión impide añadirlo accidentalmente. El árbol publicado en `74f5da5` incorpora la retirada. Las versiones históricas conservan los metadatos.

### Evidencia de la entrega

Pasaron 190 pruebas automatizadas, sin omisiones. Chrome recorrió los cinco mapas, el proyecto de Cima, la navegación por teclado, el regreso desde el Laboratorio y la reanudación móvil. La muestra móvil de Summit Motion registró 24 intervalos rAF con mediana de 4,2 ms y máximo de 4,3 ms en este equipo. La macrofase verificó los 177 casos y 48 ejemplos de JavaScript en el Worker de Chrome. SQLite ejecutó los 132 casos y 36 ejemplos de SQL. Se consultaron las 63 referencias web oficiales y verificaron las 103 citas de la biblioteca privada. La preparación y consulta de SQL respetan la misma política. Go y Rust se probaron en los flujos de lectura, edición y etiquetado manual de la aplicación. Sus programas requieren compiladores locales. [Costa](capturas/macrofase-01/costa.png) · [Formulario](capturas/macrofase-01/demo-costa.png) · [Archipiélago](capturas/macrofase-01/archipielago.png) · [Rust en móvil](capturas/macrofase-01/rust-movil.png).

Pasaron 185 pruebas automatizadas, incluidas las 183 de base. Chrome ejecutó los 50 casos de Cima en Pyodide y rechazó un gestor que informaba de éxito sin guardar el archivo. Se verificaron seis hitos independientes, la acreditación final y su invalidación al editar. Una instalación limpia con `npm ci --offline` arrancó sin inventario, índice, Ollama ni base de cuentas. Inicio respondió 200 y la API de biblioteca indicó que faltaba el índice. En la comprobación única con Ollama real, el Reviewer atribuyó la corrección a las pruebas, la legibilidad al análisis estático y calificó la eficiencia como no evaluable. [Mapa](capturas/05C2C/cima-mapa.png) · [Integración en móvil](capturas/05C2C/integracion-movil.png) · [Aceptación del gestor](capturas/05C2C/gestor-aceptacion.png) · [Proyecto](capturas/05C2C/proyecto-cima.png).

En 05C.2B pasaron 183 pruebas, incluidas las 181 de base. Chrome 158 comprobó 48 casos en Pyodide, doce ejemplos y predicciones, la reanudación y la acreditación de un hito tras recargar. Se probó la búsqueda con el servidor real desde Biblioteca y desde una lección. Una consulta al Tutor con Ollama local recibió una cita del índice efectivo. El Reviewer se comprobó mediante sus pruebas de integración y de enlaces curriculares. [Mapa](capturas/05C2B/ciudad-mapa.png) · [Hitos](capturas/05C2B/biblioteca-hitos.png) · [Estado en móvil](capturas/05C2B/estado-movil.png).

En 05C.2A la base pasó 180 pruebas y la entrega pasó 181, sin omisiones. Chrome 158 ejecutó los 37 casos de los diez nuevos talleres y los diez ejemplos y predicciones en Pyodide. Se comprobó el descarte de archivos entre ejecuciones, el acceso por teclado al lector, la reanudación tras recargar y la vista de 390 px. También pasaron las regresiones de Academia, Mundos y 05C.1.

El Tutor respondió sobre CSV con el modelo local instalado `qwen2.5-coder:7b`. El Reviewer evaluó dos ejercicios sintéticos con cuatro casos reales de navegador cada uno. En «Preparar un envío», atribuyó la corrección a las pruebas y los requisitos al analizador estático. Marcó la eficiencia como no evaluable y devolvió los cinco criterios de la rúbrica.

[Mapa del Cañón](capturas/05C2A/canon-mapa.png) · [Comparación en móvil](capturas/05C2A/json-csv-movil.png) · [Resultados del taller CSV](capturas/05C2A/gastos-csv-taller.png)

## Patrón curricular reutilizable

1. Añade el tema con un identificador estable a `curriculum.js` y al final de la unidad correspondiente en `academy.js`. Incluye objetivo observable, prerrequisitos, un contraste visual, ejemplo con salida, pregunta conceptual, predicción y resumen.
2. Reutiliza los ocho pasos de `course.js`. Compón un diagrama con dos escenarios o genera la traza del ejemplo propio con `tools/python-trace.py` cuando seguir el estado paso a paso ayude. Las demás rutas pueden presentar comparaciones sin un trazador nuevo.
3. Da de alta la práctica guiada y el reto independiente en `problems.js`, con casos típicos y límite, pistas escalonadas y solución explicada. Usa `checks` para restricciones de Python que el analizador pueda comprobar. Relaciona actividades de LeetCode desde `practice-catalog.js` usando sus identificadores.
4. Añade ideas originales, pregunta y citas mediante `cite()` en `lesson-depth.js`. Comprueba la ubicación en el índice privado. El Tutor resuelve el contexto por identificador y el Reviewer usa el orden de `academy.js`.
5. Reutiliza `study-session.js` y el esquema v4. Prueba la navegación, el guardado con datos sintéticos, la salida real y la reanudación. Los lenguajes nuevos siguen sujetos a la disponibilidad de su entorno de ejecución.

## Ejecución y comprobación

Sitio estático, desde la raíz:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Abre `http://127.0.0.1:8000/`. La aplicación carga sus recursos localmente. Bajo `file://` se puede consultar material y editar borradores. Para ejecutar Python o JavaScript dentro del Laboratorio se necesita HTTP.

Servidor completo (Node.js 22.13 o posterior), necesario para cuentas, SQL, tutor y biblioteca personal:

```powershell
npm install
npm run db:local
npm start
```

Abre `http://localhost:8787`. La guía [CUENTAS_Y_OLLAMA.md](CUENTAS_Y_OLLAMA.md) detalla cada función, la conexión con Ollama y la activación pendiente de Neon y del correo real. Usa otra terminal para las pruebas:

```powershell
npm test
python -X utf8 -B tests/academy_browser.py
python -X utf8 -B tests/worlds_browser.py
python -X utf8 -B tests/python_05c1_browser.py
python -X utf8 -B tests/python_05c2a_browser.py --captures docs/capturas/05C2A
python -X utf8 -B tests/python_05c2b_browser.py --library-url http://localhost:8787
python -X utf8 -B tests/python_05c2c_browser.py --captures docs/capturas/05C2C
python -X utf8 -B tests/multilanguage_browser.py --url http://localhost:8787
```

`npm test` ejecuta `node --test` con almacenamiento simulado, PostgreSQL embebido en memoria y un Ollama simulado. `tests/static-analysis.test.mjs` cubre el analizador y la revisión híbrida (sin Python, las pruebas del analizador se omiten). `npm run ai:review-eval` compara el revisor con y sin análisis estático contra el Ollama real y guarda el informe en `.local/ai-bench/`. Las pruebas de navegador usan el Playwright y el Chromium instalados en el entorno de desarrollo. Crean un servidor temporal y contextos de navegador aislados. La prueba de mundos cubre autoplay, preferencia guardada, movimiento reducido, trazado a seis anchuras, tabulación y recursos de Go y Rust. [Capturas de los mundos](design/worlds-polish/index.html).

## Módulos

| Área | Archivos principales y responsabilidad |
| --- | --- |
| Inicio y navegación | `index.html`, `assets/js/app.js`, `studio.js` y `studio-navigation.js` coordinan vistas, foco, scroll y métricas. |
| Contenido | `heritage.js` conserva el catálogo histórico y su orden. `academy.js`, `curriculum.js`, `unit-examples.js`, `diagnostic-bank.js`, `diagnostic-bank-extra.js`, `problems.js` y `lesson-depth.js` definen rutas, lecciones, preguntas, ejercicios y citas de libros. |
| Mapas y actividades | `worlds.js`, `station-trail.js`, `course.js` y `unit-work.js`. El trazado SVG se recalcula desde los centros de los iconos con ResizeObserver. El orden del DOM determina la navegación por teclado. |
| Biblioteca y práctica | `library.js`, `library-collection.js` («Tu colección»), `diagnostic.js`, `lab-browser.js` y `laboratory.js`. `owner-catalog.js`, `leetcode-guides.js` y `practice-catalog.js` relacionan retos, variantes, lenguajes y materiales originales. |
| Ejecución | `runtime.js`, `assets/runtime/sandbox.html`, `execute.js` (Pyodide 0.27.7 local) y `execute-js.js` (JavaScript cargado desde un Blob, sin `eval`). Iframe de origen opaco, Worker por ejecución, política sin red, 4 segundos y 16 KiB de salida. SQL usa `server/sql-runner.mjs` y `sql-child.mjs`: proceso hijo, SQLite en memoria, sin ATTACH ni PRAGMA y 3 segundos. |
| Perfil y datos | `profile.js`, `study-session.js` y `storage.js`. La edición del perfil usa el mismo mecanismo de validación y guardado que el progreso. |
| Experiencia guiada | `smart-diagnostic.js` (banco y motor adaptativo), `badges.js` (insignias derivadas), `code-editor.js` (editor ligero con Python, JavaScript y SQL) y `assets/css/experience.css`, que se carga al final. |
| Cuenta | `account.js` (pantallas), `account-rules.js` (validación compartida con el servidor), `account-api.js` (cliente, huella del avance y decisión de sincronización) y `assets/css/account.css`. |
| Tutor IA | `tutor.js` (panel, modos y revisión) y `tutor-core.js` (reglas puras: límites, flujo NDJSON, historial breve y Markdown mínimo pintado con `textContent`), con `assets/css/tutor.css`. |
| Servidor | `server/index.mjs` arranca; `app.mjs` enruta; `config.mjs` lee `.env`; `auth.mjs` (Better Auth), `database.mjs` (pg o PGlite), `progress.mjs` (avance por cuenta con revisiones), `mailer.mjs` (SMTP o `.local/outbox`), `ai.mjs` y `ai/` (proveedor Ollama, contexto, pistas, revisor, guardas de código nuevo, cola y caché), `verify.mjs` (verificación de SQL en el servidor), `analysis/` (análisis estático de Python con `ast` en un subproceso, sin ejecutar el código; Ruff opcional), `library.mjs` (índice FTS5 de solo lectura) y `static.mjs` (archivos con CSP). `tools/dev-db.mjs` y `tools/library-index.mjs` preparan `.env` y el índice. |

Los nombres de archivo sin prefijo de la tabla pertenecen a `assets/js/`, salvo `execute.js` y `execute-js.js`, que están en `assets/runtime/`.

## Persistencia y limitaciones

La clave académica es `miRoadmapProgramacionV1`. El respaldo JSON usa **esquema v4**. Conserva `checks`, `quizPassed`, `quizScores`, `diagnosis` y `notes` históricos, además de `profile`, `competencyAssessment`, `lessons`, `drafts`, `externalPractice`, `diagnosticAnswers` y, desde v4, `evidence` (`verified`, `readings` y `courses`). Visitas, comprensión, borradores y comprobaciones manuales tienen significados diferentes. La importación valida versiones v1–v4 contra los catálogos y preserva datos incompatibles. Las operaciones destructivas comprueban el estado antes y después de la confirmación. localStorage no garantiza atomicidad entre pestañas.

Con cuenta, el servidor guarda el avance por usuario con número de revisión. Una revisión obsoleta devuelve un conflicto en vez de sobrescribir, y la interfaz pide elegir qué avance conservar. La fecha de nacimiento solo se comprueba y las contraseñas nunca llegan al navegador ni a los registros. SQL tiene mapa y lecciones, pero no figura entre los lenguajes del perfil académico (`SUPPORTED_LANGUAGES`): añadirlo requiere aprobar una migración.

Las lecciones nuevas de Python se añaden al final de cada unidad con identificadores propios. El orden relativo de las lecciones anteriores y el esquema v4 se conservan. Las unidades que solo ofrecen exploración guiada muestran «Lecciones interactivas pendientes». Las pruebas de archivos del Cañón se ejecutan exclusivamente en el runtime virtual del navegador.

La preferencia visual se guarda aparte en `miRoadmap.preferencias.movimiento`: `on` (Siempre), `off` (Desactivadas) o ausente (Automático, que sigue al sistema). `html[data-motion]` vale `full`, `gentle` u `off`; con `gentle` solo hay fundidos. Si el navegador bloquea el almacenamiento, el ajuste funciona durante la sesión. Exportar o importar el progreso académico conserva su formato.

## Referencias

El [sistema de diseño](design/DESIGN_SYSTEM.md) y las [reglas de interfaz](design/UI_UX_RULES.md) definen el tratamiento visual. El [catálogo LeetCode](catalogs/leetcode_catalog.json) conserva sus IDs en la proyección del navegador. Las decisiones históricas figuran en el [changelog](../CHANGELOG.md). Para reproducir la comprobación bibliográfica, ejecuta `node tools/verify-references.mjs --db <ruta-privada>` usando un índice fuera de la carpeta servida.
