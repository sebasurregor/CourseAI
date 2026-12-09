# Transferencia de Learning Worlds

## Estado del producto

Academia en español con cinco vistas educativas, **Cuenta** y **Perfil**. Funciona como sitio estático y, de forma opcional, con un servidor local en Node.js. La entrega está en `feat/diagnostico-personalizado`. El HEAD comprobado es `83a865d`, sin publicar. El rendimiento del Tutor IA y la consolidación del revisor siguen sin confirmar en el árbol de trabajo. Los ZIP de `backup/` corresponden a estados anteriores: `pre-evolution-04.zip` (antes de 04A), `pre-claude-05.zip` (antes de la experiencia guiada) y `design-refresh-01-5d749b7.zip`.

Aprender contiene ocho unidades históricas, cada una con un paisaje y ocho estaciones. Python ofrece ocho lecciones interactivas y JavaScript (Costa) y SQL (Archipiélago), cuatro cada uno, con comprensión, predicción de salida, reto con casos y «Profundiza con tus libros». Las demás unidades combinan exploración guiada, recursos, proyectos y evaluaciones de unidad. Los mapas de Go y Rust enlazan la documentación, la práctica externa y la biblioteca filtrada. Su temario identifica la ampliación pendiente.

El Laboratorio incluye 60 ejercicios originales (28 de Python, 16 de JavaScript y 16 de SQL) y 50 actividades externas de LeetCode con 47 problemas de origen. El taller presenta editor con resaltado, terminal debajo, entrada o datos de prueba plegables, pistas con bombilla que se desbloquean en orden y «Revisar con IA» en la evaluación. La revisión muestra puntuación y cobertura, análisis estático, actividad recomendada con navegación y «Volver al editor». Diagnóstico es adaptativo: 120 preguntas propias en 10 competencias (12 por competencia, 4 de cada nivel), rotación de preguntas entre intentos y orden de opciones variable, autopercepción antes de cada tema y cinco afirmaciones de cierre, clasificación de la especificación 03_01 y margen beta-binomial orientativo. Exige el perfil completado.

Cuenta es una sección propia con pantalla dividida inspirada en los nodos de Figma 6:1929 y 6:67: registro, inicio de sesión con usuario o correo, verificación de correo, recuperación y revisión antes de sincronizar. Perfil reúne 14 insignias, perfil académico y preferencia de movimiento con tres niveles. El asistente del perfil usa la mascota de `diagnostic.js` (`guideMascot`) en un globo de diálogo con barra de progreso. El botón **Tutor IA** abre el chat de ayuda en cualquier vista. El banner utiliza 50 ambientes decorativos locales. Inicio muestra «Continuar lección» solo con actividad previa, progreso por lenguaje e insignias recientes. Las vistas muestran objetivo y una acción «← Volver a…» según el historial de navegación.

## Estado por área (2026-12-08)

| Área | Estado | Qué funciona | Qué falta |
| --- | --- | --- | --- |
| Knowledge Library | Parcial | Índice privado FTS5 de solo lectura: 174 libros y 60 cuadernos de Álvarez con licencia, citados por sección. «Profundiza con tus libros» en 16 lecciones, con edición, página impresa e identificador SHA-256. `npm run library:verify` comprueba las 25 citas con identificador. | Verificar las 18 citas sin identificador de las lecciones de JavaScript y SQL. Un libro escaneado no tiene texto. |
| Currículos por lenguaje | Parcial | Python con 8 lecciones: entorno, variables, operadores, condicionales, while, for, funciones y listas, con visualización paso a paso en las cuatro últimas. JavaScript y SQL con 4 cada uno. Go y Rust con mapa, documentación oficial y biblioteca filtrada. | Valle: terminal y Git. Ríos: cadenas, tuplas, diccionarios, conjuntos, pilas y colas, búsqueda y ordenamiento (marcados «en preparación»). Mundos 4–8 de Python sin lecciones. |
| Motor de lecciones | Implementado | `lesson-depth.js` define comprensión, predicción, reto con casos y lecturas como datos. `tests/routes.test.mjs` ejecuta soluciones y ejemplos. | Solo contenido: el motor no necesita cambios para añadir lecciones. |
| Smart Assessment | Implementado, con límites | Diagnóstico adaptativo de 120 preguntas en 10 competencias. Revisor híbrido: pruebas + análisis estático de Python (`ast`, sin ejecutar el código) + IA, con rúbrica verificable y pistas en tres niveles. Cobertura de la rúbrica 50 % → 67,5 % y 0 afirmaciones falsas en la [medición](REVIEWER_ANALISIS_ESTATICO.md#medición-05b-2026-12-08). SQL verificado en el servidor. | La ejecución independiente de Python y JavaScript en el servidor necesita un aislamiento nuevo; hoy es formativa. JavaScript y SQL no tienen análisis estático. Ruff es opcional y no está instalado. |
| Perfil | Implementado | Asistente guiado, 14 insignias, perfil académico y preferencia de movimiento. | SQL fuera de `SUPPORTED_LANGUAGES` (requiere una migración aprobada). |
| Autenticación | Implementado en local | Better Auth: registro, inicio de sesión con usuario o correo, verificación, recuperación e identidad comprobada en el servidor. | Correo real: sin `SMTP_URL`, los mensajes van a `.local/outbox`. |
| Neon | Pendiente | El código admite PostgreSQL por `DATABASE_URL`. Hoy usa PGlite local. | Crear el proyecto y la cadena de conexión (requiere tu autorización). |
| Sincronización | Implementado en local | Avance por cuenta con número de revisión; un conflicto pide elegir qué conservar. Probado con PGlite. | Probarla contra Neon. |
| UI/UX | Implementado | Soft Light, identidad Summit, ilustraciones de mundos, las 20 reglas, panel del Tutor y revisión por campos con divulgación progresiva y enlaces que navegan. | Revisar la revisión con lector de pantalla real. |

IA: el tutor local con Ollama (`qwen2.5-coder:7b`) está activo en el `.env` de este equipo; `.env.example` lo deja desactivado. Rendimiento e integridad en [IA_RENDIMIENTO.md](IA_RENDIMIENTO.md). Proveedores remotos investigados, sin activar, en [IA_PROVEEDORES.md](IA_PROVEEDORES.md).

**Siguiente bloque recomendado:**

1. Completar los Ríos: primero cadenas y diccionarios, después pilas y colas (ya hay cita verificada en EDA I), búsqueda y ordenamiento. Usar el mismo patrón: traza con `tools/python-trace.py`, 4 talleres, citas con `cite()` y, si el enunciado impone una restricción, su entrada `checks` en `problems.js`.
2. Ampliar después las lecciones de JavaScript y SQL y verificar sus 18 citas sin identificador.
3. Decidir si se instala Ruff (`RUFF_PATH`) para ampliar las reglas de estilo; requiere aprobación.

## Estado del contenido educativo (comprobado el 2026-12-08)

Cifras obtenidas del código (`curriculum.js`, `academy.js`, `problems.js`, `lesson-depth.js`, `smart-diagnostic.js`) y del índice privado, no estimadas. El currículo de Python **no** está completo.

**Lecciones interactivas: 16.** Cada una tiene comprensión, predicción de salida, reto con casos y «Profundiza con tus libros».

| Lenguaje | Unidad | Lecciones disponibles | Falta en la unidad |
| --- | --- | --- | --- |
| Python | 0 · Preparar el entorno | entorno | Terminal y rutas; Git: commits e historial |
| Python | 1 · Fundamentos y pensamiento algorítmico | variables, operadores, condicionales, ciclo while, ciclo for, funciones | Nada declarado |
| Python | 2 · Estructuras de datos y algoritmos básicos | listas | Cadenas, tuplas, diccionarios, conjuntos, pilas y colas, búsqueda, ordenamiento |
| Python | 3 · Modularidad, archivos, depuración y pruebas | Ninguna | Todas (solo exploración guiada y recursos) |
| Python | 4 · Programación orientada a objetos y diseño | Ninguna | Todas |
| JavaScript | 5 · JavaScript y fundamentos de desarrollo web | valores, decisiones, bucles, funciones | Sin temario adicional definido |
| SQL | 6 · SQL, bases de datos y servicios web | consultas, ordenar, resúmenes, uniones | Sin temario adicional definido |
| Python | 7 · Aplicación completa e ingeniería de software | Ninguna | Todas |
| Go y Rust | Mapas propios | Ninguna | Lecciones (hoy: documentación oficial, práctica externa y biblioteca filtrada) |

Visualización paso a paso (`lesson-traces.js`): ciclo while, ciclo for, funciones y listas.

**Talleres y ejercicios.**

- 60 talleres originales con casos de prueba:
  - Python: 28 (4 por lección en variables, operadores, condicionales, while, for, funciones y listas; entorno no tiene taller), 87 casos.
  - JavaScript: 16, 55 casos.
  - SQL: 16, 48 casos.
- 8 talleres de Python declaran restricciones que comprueba el análisis estático: usar while, no usar `str`, `len` o `max`, usar `pop` y `append`, devolver sin imprimir.
- 50 actividades externas de LeetCode (47 problemas de origen), con enunciado en la plataforma original.

**Preguntas.**

- Diagnóstico: 120 preguntas propias (10 competencias × 12; 54 de comprensión, 36 de razonamiento y 30 guiadas) y 5 afirmaciones de cierre.
- Lecciones: 16 preguntas de comprensión con opciones, 16 predicciones de salida y 16 preguntas de «Profundiza».

**Documentos realmente indexados** (`%LOCALAPPDATA%\RoadCode\library.sqlite`, solo en este equipo):

- 234 documentos: 162 PDF, 12 EPUB y 60 cuadernos IPYNB de cuatro cursos de Álvarez.
- 233 tienen texto. Uno está escaneado y no tiene texto.
- 65 415 páginas o secciones, de las que 64 370 tienen texto indexado.

No todos los libros de `C:\Personal\Books-Collection-main` están citados en las lecciones: la búsqueda los usa, pero las citas fijas son las de la tabla siguiente.

**Referencias.** 43 citas en «Profundiza»:

- 25 tienen huella SHA-256 y `npm run library:verify` las comprueba contra el índice, con 0 fallos el 2026-12-08. Corresponden a las 8 lecciones de Python, de 2 a 4 por lección.
- 18 no tienen identificador y siguen sin verificar: las 8 lecciones de JavaScript y SQL, de 2 o 3 por lección.

La revisión con IA solo muestra como «verificadas» las 25 primeras.

**Contenido que todavía falta:**

- Python:
  - Unidad 0: 2 lecciones.
  - Unidad 2: 7 lecciones.
  - Unidades 3, 4 y 7: sin lecciones interactivas.
- JavaScript y SQL: temario más allá de 4 lecciones y verificación de sus 18 citas.
- Go y Rust: lecciones.
- Ejecución de Python y JavaScript verificada en el servidor (hoy, los resultados del navegador son formativos).
- Análisis estático para JavaScript y SQL.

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
```

`npm test` ejecuta `node --test` con almacenamiento simulado, PostgreSQL embebido en memoria y un Ollama simulado. `tests/static-analysis.test.mjs` cubre el analizador y la revisión híbrida (sin Python, las pruebas del analizador se omiten). `npm run ai:review-eval` compara el revisor con y sin análisis estático contra el Ollama real y guarda el informe en `.local/ai-bench/`. Las pruebas de navegador usan el Playwright y el Chromium instalados en el entorno de desarrollo. Crean un servidor temporal y contextos de navegador aislados. La prueba de mundos cubre autoplay, preferencia guardada, movimiento reducido, trazado a seis anchuras, tabulación y recursos de Go y Rust. [Capturas de los mundos](design/worlds-polish/index.html) y [recorrido visual](design/academia-actual/index.html).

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

Las lecciones nuevas de Python se añaden al final de su unidad y no cambian los identificadores ni el orden de las anteriores, así que el progreso guardado no necesita migración. Las unidades con `pending` muestran «en preparación» y no se marcan como completadas. Las soluciones de Python se verifican con CPython 3.12 en `tests/lessons-python.test.mjs`. Las 87 pruebas de casos también se ejecutaron con Pyodide en Chrome 158, dentro del Laboratorio (2026-12-08). El panel de navegador integrado de Claude no ejecuta el iframe aislado (`sandbox.html`): falla igual con `console.log(1+1)`. Para probar el Laboratorio, usa Chrome o Edge.

La preferencia visual se guarda aparte en `miRoadmap.preferencias.movimiento`: `on` (Siempre), `off` (Desactivadas) o ausente (Automático, que sigue al sistema). `html[data-motion]` vale `full`, `gentle` u `off`; con `gentle` solo hay fundidos. Si el navegador bloquea el almacenamiento, el ajuste funciona durante la sesión. Exportar o importar el progreso académico conserva su formato.

## Referencias y trabajo pendiente

- Las decisiones visuales están en [DESIGN_SYSTEM.md](design/DESIGN_SYSTEM.md) y las [20 reglas de interfaz](design/UI_UX_RULES.md). Los estilos están en `assets/css/`, los paisajes en `assets/img/worlds/` y los iconos, el favicon y la licencia de Devicon en `assets/icons/`. SQL usa un pictograma propio de base de datos.
- El catálogo fuente de LeetCode está en [leetcode_catalog.json](catalogs/leetcode_catalog.json). `tools/sync-leetcode.cjs` regenera su proyección para el navegador. Mantén los identificadores, el orden y las variantes.
- [04B](catalogs/KNOWLEDGE_LIBRARY.md): la colección del propietario está en `C:\Personal\Books-Collection-main` y se lee en modo de solo lectura. El índice privado está en `%LOCALAPPDATA%\RoadCode\library.sqlite`, fuera del repositorio: 234 documentos (174 libros y 60 cuadernos), 233 con texto (uno escaneado) y 65 415 páginas o secciones. Los cursos de Álvarez se leen desde sus ZIP en `../Clases_Ejemplos/Cursos gratis EAFIT` (`--courses` o `LIBRARY_COURSES`). Solo se indexan los cuatro cursos de la lista blanca de `tools/course-notebooks.mjs`. Se citan con autor, licencia y enlace al repositorio público. Los originales, el índice y los fragmentos nunca se publican.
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
