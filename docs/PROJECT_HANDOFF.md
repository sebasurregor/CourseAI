# Transferencia de Learning Worlds

## Estado del producto

Academia en español con cinco vistas educativas, **Cuenta** y **Perfil**. Funciona como sitio estático y, de forma opcional, con servidor local en Node.js. La entrega 05C.1 está en el árbol de trabajo de `feat/diagnostico-personalizado`, sobre `ac2ba40`.

`docs/MASTER_PRODUCT_BRIEF.md` no aparece en el árbol ni en el historial disponible. El alcance se contrastó con el handoff recibido, `PROJECT_CONTEXT.md`, las especificaciones y los catálogos vigentes.

Aprender contiene ocho unidades históricas, cada una con un paisaje y ocho estaciones. Python ofrece 17 lecciones interactivas y JavaScript (Costa) y SQL (Archipiélago), cuatro cada uno. Las demás unidades combinan exploración guiada, recursos, proyectos y evaluaciones de unidad. Los mapas de Go y Rust enlazan la documentación, la práctica externa y la biblioteca filtrada.

El Laboratorio incluye 78 talleres originales (46 de Python, 16 de JavaScript y 16 de SQL) y 50 actividades externas de LeetCode con 47 problemas de origen. La revisión muestra puntuación y cobertura, análisis estático y una actividad recomendada. Diagnóstico mantiene 120 preguntas propias en 10 competencias, además de cinco afirmaciones de cierre. Cuando una respuesta requiere repaso, el punto de partida puede enlazar una lección específica de Python.

Cuenta es una sección propia con pantalla dividida inspirada en los nodos de Figma 6:1929 y 6:67: registro, inicio de sesión con usuario o correo, verificación de correo, recuperación y revisión antes de sincronizar. Perfil reúne 14 insignias, perfil académico y preferencia de movimiento con tres niveles. El asistente del perfil usa la mascota de `diagnostic.js` (`guideMascot`) en un globo de diálogo con barra de progreso. El botón **Tutor IA** abre el chat de ayuda en cualquier vista. El banner utiliza 50 ambientes decorativos locales. Inicio muestra «Continuar lección» solo con actividad previa, progreso por lenguaje e insignias recientes. Las vistas muestran objetivo y una acción «← Volver a…» según el historial de navegación.

## Estado por área (2026-12-09)

| Área | Estado | Qué funciona | Qué falta |
| --- | --- | --- | --- |
| Knowledge Library | Implementado | Índice FTS5 de solo lectura. Se verificaron las 61 citas de las 25 lecciones contra un índice temporal reconstruido con 174 libros y 60 cuadernos de Álvarez. | Un libro escaneado carece de texto. El índice temporal de prueba no se instala en la aplicación. |
| Currículos por lenguaje | Parcial | Python tiene 17 lecciones en Valle, Bosque y Ríos. JavaScript y SQL tienen cuatro cada uno. Go y Rust tienen mapa y recursos. | Cañón, Ciudad y Cima requieren lecciones interactivas. |
| Motor de lecciones | Implementado | Ocho pasos, diagramas comparables, trazas, predicción, reto y profundización. Los datos de contenido enlazan automáticamente el Laboratorio, el Tutor y el progreso. | Los nuevos currículos pueden reutilizar los mismos catálogos y componentes. |
| Smart Assessment | Implementado, con límites | Diagnóstico adaptativo de 120 preguntas en 10 competencias. Revisor híbrido: pruebas + análisis estático de Python (`ast`, sin ejecutar el código) + IA, con rúbrica verificable y pistas en tres niveles. Cobertura de la rúbrica 50 % → 67,5 % y 0 afirmaciones falsas en la [medición](REVIEWER_ANALISIS_ESTATICO.md#medición-05b-2026-12-08). SQL verificado en el servidor. | La ejecución independiente de Python y JavaScript en el servidor necesita un aislamiento nuevo; hoy es formativa. JavaScript y SQL no tienen análisis estático. Ruff es opcional y no está instalado. |
| Perfil | Implementado | Asistente guiado, 14 insignias, perfil académico y preferencia de movimiento. | SQL fuera de `SUPPORTED_LANGUAGES` (requiere una migración aprobada). |
| Autenticación | Implementado en local | Better Auth: registro, inicio de sesión con usuario o correo, verificación, recuperación e identidad comprobada en el servidor. | Correo real: sin `SMTP_URL`, los mensajes van a `.local/outbox`. |
| Neon | Pendiente | El código admite PostgreSQL por `DATABASE_URL`. Hoy usa PGlite local. | Crear el proyecto y la cadena de conexión (requiere tu autorización). |
| Sincronización | Implementado en local | Avance por cuenta con número de revisión; un conflicto pide elegir qué conservar. Probado con PGlite. | Probarla contra Neon. |
| UI/UX | Implementado | Soft Light, identidad Summit, ilustraciones de mundos, las 20 reglas, panel del Tutor y revisión por campos con divulgación progresiva y enlaces que navegan. | Revisar la revisión con lector de pantalla real. |

IA: el tutor local con Ollama (`qwen2.5-coder:7b`) está activo en el `.env` de este equipo; `.env.example` lo deja desactivado. Rendimiento e integridad en [IA_RENDIMIENTO.md](IA_RENDIMIENTO.md). Proveedores remotos investigados, sin activar, en [IA_PROVEEDORES.md](IA_PROVEEDORES.md).

## Estado del contenido educativo (comprobado el 2026-12-09)

Cifras obtenidas del código (`curriculum.js`, `academy.js`, `problems.js`, `lesson-depth.js`, `smart-diagnostic.js`) y del índice privado, no estimadas. El currículo de Python **no** está completo.

**25 lecciones interactivas.** Cada una incluye comprensión, predicción de salida, reto con casos y «Profundiza con tus libros».

| Lenguaje | Unidad | Lecciones disponibles | Falta en la unidad |
| --- | --- | --- | --- |
| Python | 0 · Preparar el entorno | entorno, terminal y rutas, Git e historial | Catálogo interactivo enumerado cubierto |
| Python | 1 · Fundamentos y pensamiento algorítmico | variables, operadores, condicionales, ciclo while, ciclo for, funciones | Nada declarado |
| Python | 2 · Estructuras de datos y algoritmos básicos | listas, cadenas, tuplas, diccionarios, conjuntos, pilas y colas, búsqueda, ordenamiento | Catálogo interactivo enumerado cubierto |
| Python | 3 · Modularidad, archivos, depuración y pruebas | Ninguna | Todas (solo exploración guiada y recursos) |
| Python | 4 · Programación orientada a objetos y diseño | Ninguna | Todas |
| JavaScript | 5 · JavaScript y fundamentos de desarrollo web | valores, decisiones, bucles, funciones | Sin temario adicional definido |
| SQL | 6 · SQL, bases de datos y servicios web | consultas, ordenar, resúmenes, uniones | Sin temario adicional definido |
| Python | 7 · Aplicación completa e ingeniería de software | Ninguna | Todas |
| Go y Rust | Mapas propios | Ninguna | Lecciones (hoy: documentación oficial, práctica externa y biblioteca filtrada) |

Hay trazas de Python en while, for, funciones, listas, cadenas, diccionarios y búsqueda. Las otras seis lecciones de 05C.1 comparan dos situaciones con el diagrama del motor.

**Talleres y ejercicios.**

- 78 talleres originales con casos de prueba.
  - Python tiene 46 talleres y 155 casos. 05C.1 añade nueve talleres guiados y nueve retos independientes, con 68 casos.
  - JavaScript: 16, 55 casos.
  - SQL: 16, 48 casos.
- Diez talleres de Python declaran restricciones que comprueba el análisis estático. Los casos de salida de «Localizar una baliza» y la presencia de un `while` no demuestran por sí solos la complejidad de búsqueda.
- Hay 50 actividades externas de LeetCode (47 problemas de origen). Veinte se relacionan también con los temas nuevos y conservan sus identificadores y progreso.

**Preguntas.**

- Diagnóstico: 120 preguntas propias (10 competencias × 12; 54 de comprensión, 36 de razonamiento y 30 guiadas) y 5 afirmaciones de cierre.
- Lecciones con 75 preguntas en total. Se añadieron nueve de comprensión, nueve de predicción y nueve de profundización.

**Documentos indexados en la verificación privada:**

- 234 documentos: 162 PDF, 12 EPUB y 60 cuadernos IPYNB de cuatro cursos de Álvarez.
- 233 tienen texto. Uno está escaneado y no tiene texto.
- 65 415 páginas o secciones, de las que 64 370 tienen texto indexado.

**Referencias.** Las 61 citas tienen huella y ubicación comprobadas, incluidas 18 recuperadas del primer catálogo de JavaScript y SQL y 18 añadidas en 05C.1. Se corrigieron páginas y apartados como los de «Loops and Lists», NULL, agregación y uniones. Las búsquedas consultan páginas locales de la colección, que queda fuera del repositorio.

## Dependencias curriculares pendientes

El catálogo `academy.js` enumeraba nueve lecciones pendientes en las unidades 0 y 2. Cañón, Ciudad y Cima tienen alcance temático en `heritage.js` y necesitan un catálogo de lecciones antes de estimar cuántas faltan.

| Unidad | Preparación ya disponible | Temas pendientes de convertir en lecciones |
| --- | --- | --- |
| 3 · Cañón | Funciones, rutas y diccionarios | Imports y módulos, archivos y JSON, excepciones y depuración, pruebas con casos límite |
| 4 · Ciudad | Funciones y estructuras de datos | Clases e instancias, validación de estado, composición y pruebas de métodos. La separación de persistencia aprovecha Cañón. |
| 7 · Cima | Temario de requisitos, diseño y proyecto | Criterios de aceptación, capas, validación y pruebas del proyecto. Requiere la práctica de las unidades 3 y 4, además de HTTP y SQL si el proyecto usa una API con datos persistidos. |

Git e historial permite practicar sobre un modelo en el Laboratorio y seguir los comandos en un repositorio de práctica local. El entorno virtual, trabajo remoto con Git y algoritmos de ordenamiento escritos desde cero quedan en el temario o en las lecturas. Python y JavaScript siguen con ejecución formativa en el navegador. La verificación independiente en servidor está disponible para SQL.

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
python -X utf8 -B tests/python_05c1_browser.py --captures docs/capturas/05C1
```

`npm test` ejecuta `node --test` con almacenamiento simulado, PostgreSQL embebido en memoria y un Ollama simulado. `tests/static-analysis.test.mjs` cubre el analizador y la revisión híbrida (sin Python, las pruebas del analizador se omiten). `npm run ai:review-eval` compara el revisor con y sin análisis estático contra el Ollama real y guarda el informe en `.local/ai-bench/`. Las pruebas de navegador usan el Playwright y el Chromium instalados en el entorno de desarrollo. Crean un servidor temporal y contextos de navegador aislados. La prueba de mundos cubre autoplay, preferencia guardada, movimiento reducido, trazado a seis anchuras, tabulación y recursos de Go y Rust. [Capturas de los mundos](design/worlds-polish/index.html) y [recorrido visual](design/academia-actual/index.html).

La suite pasó 177 pruebas antes de 05C.1 y 180 después. La integración del Tutor y del Reviewer se probó con Ollama simulado. El caso nuevo de búsqueda comprueba que la recomendación y el historial conserven el origen formativo del navegador.

En Chrome 158 se comprobaron las nueve lecciones, el foco al volver, el progreso tras recargar, el filtro de LeetCode, la vista móvil y los 68 casos nuevos de Pyodide. También pasaron las pruebas existentes de academia y de mundos. [Mapa de Ríos](capturas/05C1/rios-mapa.png) · [Búsqueda en móvil](capturas/05C1/busqueda-movil.png) · [Taller con casos superados](capturas/05C1/ordenamiento-taller.png).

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

Las lecciones nuevas de Python se añaden al final de cada unidad con identificadores propios. El orden relativo de las lecciones anteriores y el esquema v4 se conservan. Las unidades que solo ofrecen exploración guiada muestran «Lecciones interactivas pendientes». `tests/lessons-python.test.mjs` cubre los 155 casos de referencia con CPython 3.12 y comprueba que los 46 programas iniciales requieran trabajo. Para comprobar el entorno Pyodide del Laboratorio, usa Chrome o Edge.

La preferencia visual se guarda aparte en `miRoadmap.preferencias.movimiento`: `on` (Siempre), `off` (Desactivadas) o ausente (Automático, que sigue al sistema). `html[data-motion]` vale `full`, `gentle` u `off`; con `gentle` solo hay fundidos. Si el navegador bloquea el almacenamiento, el ajuste funciona durante la sesión. Exportar o importar el progreso académico conserva su formato.

## Referencias y trabajo pendiente

- Las decisiones visuales están en [DESIGN_SYSTEM.md](design/DESIGN_SYSTEM.md) y las [20 reglas de interfaz](design/UI_UX_RULES.md). Los estilos están en `assets/css/`, los paisajes en `assets/img/worlds/` y los iconos, el favicon y la licencia de Devicon en `assets/icons/`. SQL usa un pictograma propio de base de datos.
- El catálogo fuente de LeetCode está en [leetcode_catalog.json](catalogs/leetcode_catalog.json). `tools/sync-leetcode.cjs` regenera su proyección para el navegador. Mantén los identificadores, el orden y las variantes.
- La colección se consulta en modo de solo lectura. El índice que usa la aplicación se genera en `%LOCALAPPDATA%\RoadCode\library.sqlite`. Para 05C.1 se reconstruyó un índice temporal con `tools/library-index.mjs --db <ruta-temporal>` y se comprobó con `tools/verify-references.mjs --db <ruta-temporal>`. Los cuatro cursos de Álvarez se leen desde los ZIP locales incluidos en la lista de `tools/course-notebooks.mjs`. [Knowledge Library](catalogs/KNOWLEDGE_LIBRARY.md).
- **Pendiente de autorización:**
  - Activar Neon (`DATABASE_URL`).
  - Activar un proveedor SMTP.
  - Elegir un proveedor de IA remota (recomendado en [IA_PROVEEDORES.md](IA_PROVEEDORES.md)).
  - El modelo local ya está descargado.
- El siguiente agente puede ampliar los currículos de Go y Rust y añadir más lecciones de JavaScript y SQL. Antes de modificar actividades vinculadas a progreso, revisa las especificaciones en `docs/specifications/` y los contratos de `storage.js`.
- 04C tiene 120 preguntas y la rúbrica de código formativa del revisor.
- 04D tiene servidor, autenticación administrada con Better Auth y sincronización probada en local.
- 04E tiene el tutor y el revisor locales con Ollama.
  - Pistas en tres niveles, sin la expresión exacta.
  - Solución solo con confirmación.
  - Rúbrica con línea, fragmento y explicación.
  - Origen del resultado (navegador o servidor).
- `tools/landscapes.py` regenera Valle, Ríos y puentes, Cañón y Costa con semillas fijas (`python tools/landscapes.py --out <carpeta>` para revisarlos antes de sobrescribir). `tests/experience.test.js` cubre el banco y el motor del diagnóstico, la validación de la cuenta y el escapado del editor; `tests/routes.test.mjs` ejecuta de verdad las soluciones y ejemplos de JavaScript y SQL. El historial de decisiones está en [CHANGELOG.md](../CHANGELOG.md).
