# Transferencia de Learning Worlds

## Estado del producto

Academia en español con cinco vistas educativas, **Cuenta** y **Perfil**. Funciona como sitio estático y, de forma opcional, con un servidor local en Node.js. La entrega está en el árbol de trabajo de `feat/diagnostico-personalizado`. El HEAD comprobado es `dee92ab`. Los cambios de esta iteración (guardado v4, servidor, Cuenta, diagnóstico ampliado, tutor, biblioteca personal y rutas de JavaScript y SQL) siguen sin confirmar en el árbol de trabajo. Los ZIP de `backup/` corresponden a estados anteriores: `pre-evolution-04.zip` (antes de 04A), `pre-claude-05.zip` (antes de la experiencia guiada) y `design-refresh-01-5d749b7.zip`.

Aprender contiene ocho unidades históricas, cada una con un paisaje y ocho estaciones. Python, JavaScript (Costa) y SQL (Archipiélago) ofrecen cuatro lecciones interactivas cada uno, con comprensión, predicción de salida, reto con casos y «Profundiza con tus libros». Las demás unidades combinan exploración guiada, recursos, proyectos y evaluaciones de unidad. Los mapas de Go y Rust enlazan la documentación, la práctica externa y la biblioteca filtrada. Su temario identifica la ampliación pendiente.

El Laboratorio incluye 44 ejercicios originales (12 de Python, 16 de JavaScript y 16 de SQL) y 50 actividades externas de LeetCode con 47 problemas de origen. El taller presenta editor con resaltado, terminal debajo, entrada o datos de prueba plegables, pistas con bombilla que se desbloquean en orden y «Revisar con IA» en la evaluación. Diagnóstico es adaptativo: 120 preguntas propias en 10 competencias (12 por competencia, 4 de cada nivel), rotación de preguntas entre intentos y orden de opciones variable, autopercepción antes de cada tema y cinco afirmaciones de cierre, clasificación de la especificación 03_01 y margen beta-binomial orientativo. Exige el perfil completado.

Cuenta es una sección propia con pantalla dividida inspirada en los nodos de Figma 6:1929 y 6:67: registro, inicio de sesión con usuario o correo, verificación de correo, recuperación y revisión antes de sincronizar. Perfil reúne 14 insignias, perfil académico y preferencia de movimiento con tres niveles. El asistente del perfil usa la mascota de `diagnostic.js` (`guideMascot`) en un globo de diálogo con barra de progreso. El botón **Tutor IA** abre el chat de ayuda en cualquier vista. El banner utiliza 50 ambientes decorativos locales. Inicio muestra «Continuar lección» solo con actividad previa, progreso por lenguaje e insignias recientes. Las vistas muestran objetivo y una acción «← Volver a…» según el historial de navegación.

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

`npm test` ejecuta `node --test` con almacenamiento simulado, PostgreSQL embebido en memoria y un Ollama simulado. Las pruebas de navegador usan el Playwright y el Chromium instalados en el entorno de desarrollo. Crean un servidor temporal y contextos de navegador aislados. La prueba de mundos cubre autoplay, preferencia guardada, movimiento reducido, trazado a seis anchuras, tabulación y recursos de Go y Rust. [Capturas de los mundos](design/worlds-polish/index.html) y [recorrido visual](design/academia-actual/index.html).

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
| Servidor | `server/index.mjs` arranca; `app.mjs` enruta; `config.mjs` lee `.env`; `auth.mjs` (Better Auth), `database.mjs` (pg o PGlite), `progress.mjs` (avance por cuenta con revisiones), `mailer.mjs` (SMTP o `.local/outbox`), `ai.mjs` (Ollama), `library.mjs` (índice FTS5 de solo lectura) y `static.mjs` (archivos con CSP). `tools/dev-db.mjs` y `tools/library-index.mjs` preparan `.env` y el índice. |

Los nombres de archivo sin prefijo de la tabla pertenecen a `assets/js/`, salvo `execute.js` y `execute-js.js`, que están en `assets/runtime/`.

## Persistencia y limitaciones

La clave académica es `miRoadmapProgramacionV1`. El respaldo JSON usa **esquema v4**. Conserva `checks`, `quizPassed`, `quizScores`, `diagnosis` y `notes` históricos, además de `profile`, `competencyAssessment`, `lessons`, `drafts`, `externalPractice`, `diagnosticAnswers` y, desde v4, `evidence` (`verified`, `readings` y `courses`). Visitas, comprensión, borradores y comprobaciones manuales tienen significados diferentes. La importación valida versiones v1–v4 contra los catálogos y preserva datos incompatibles. Las operaciones destructivas comprueban el estado antes y después de la confirmación. localStorage no garantiza atomicidad entre pestañas.

Con cuenta, el servidor guarda el avance por usuario con número de revisión. Una revisión obsoleta devuelve un conflicto en vez de sobrescribir, y la interfaz pide elegir qué avance conservar. La fecha de nacimiento solo se comprueba y las contraseñas nunca llegan al navegador ni a los registros. SQL tiene mapa y lecciones, pero no figura entre los lenguajes del perfil académico (`SUPPORTED_LANGUAGES`): añadirlo requiere aprobar una migración.

La preferencia visual se guarda aparte en `miRoadmap.preferencias.movimiento`: `on` (Siempre), `off` (Desactivadas) o ausente (Automático, que sigue al sistema). `html[data-motion]` vale `full`, `gentle` u `off`; con `gentle` solo hay fundidos. Si el navegador bloquea el almacenamiento, el ajuste funciona durante la sesión. Exportar o importar el progreso académico conserva su formato.

## Referencias y trabajo pendiente

- Las decisiones visuales están en [DESIGN_SYSTEM.md](design/DESIGN_SYSTEM.md) y las [20 reglas de interfaz](design/UI_UX_RULES.md). Los estilos están en `assets/css/`, los paisajes en `assets/img/worlds/` y los iconos, el favicon y la licencia de Devicon en `assets/icons/`. SQL usa un pictograma propio de base de datos.
- El catálogo fuente de LeetCode está en [leetcode_catalog.json](catalogs/leetcode_catalog.json). `tools/sync-leetcode.cjs` regenera su proyección para el navegador. Mantén los identificadores, el orden y las variantes.
- [04B](catalogs/KNOWLEDGE_LIBRARY.md): la colección del propietario está en `C:\Personal\Books-Collection-main` y se lee en modo de solo lectura. El índice privado está en `%LOCALAPPDATA%\RoadCode\library.sqlite`, fuera del repositorio: 174 documentos, 173 con texto (uno escaneado) y 64 584 páginas. Los originales, el índice y los fragmentos nunca se publican.
- **Pendiente de autorización:** activar Neon (`DATABASE_URL`) y un proveedor SMTP, y descargar un modelo de Ollama (`qwen2.5-coder:7b`, unos 4,7 GB). El tutor queda desactivado (`AI_PROVIDER=off`) hasta entonces.
- El siguiente agente puede ampliar los currículos de Go y Rust y añadir más lecciones de JavaScript y SQL. Antes de modificar actividades vinculadas a progreso, revisa las especificaciones en `docs/specifications/` y los contratos de `storage.js`.
- 04C tiene 120 preguntas; faltan las rúbricas de código. 04D tiene servidor, autenticación administrada con Better Auth y sincronización probada en local. 04E tiene una primera versión local con Ollama («Revisar con IA»).
- `tools/landscapes.py` regenera Valle, Ríos y puentes, Cañón y Costa con semillas fijas (`python tools/landscapes.py --out <carpeta>` para revisarlos antes de sobrescribir). `tests/experience.test.js` cubre el banco y el motor del diagnóstico, la validación de la cuenta y el escapado del editor; `tests/routes.test.mjs` ejecuta de verdad las soluciones y ejemplos de JavaScript y SQL. El historial de decisiones está en [CHANGELOG.md](../CHANGELOG.md).
