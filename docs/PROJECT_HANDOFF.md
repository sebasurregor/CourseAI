# Transferencia de Learning Worlds

## Estado del producto

Academia estática en español, con cinco vistas educativas y acceso permanente a Perfil. La entrega está en el árbol de trabajo de `feat/diagnostico-personalizado`. El HEAD comprobado es `5d749b7`. Hay cambios anteriores preparados y archivos sin seguimiento. El ZIP local `backup/pre-evolution-04.zip` corresponde al estado anterior a 04A y `backup/pre-claude-05.zip`, al estado previo a la iteración de experiencia guiada.

Aprender contiene ocho unidades históricas, cada una con un paisaje y ocho estaciones. Python ofrece cuatro lecciones interactivas: preparación del entorno, variables y tipos, operadores y condicionales. Las demás unidades combinan exploración guiada, recursos, proyectos y evaluaciones de unidad. JavaScript utiliza Costa y SQL, Archipiélago. Los mapas de Go y Rust enlazan la documentación, la práctica externa y la biblioteca filtrada. Su temario identifica la ampliación pendiente.

El Laboratorio incluye 12 ejercicios originales de Python y 50 actividades externas de LeetCode con 47 problemas de origen. El taller presenta editor con resaltado, terminal debajo, entrada del programa plegable y pistas con bombilla que se desbloquean en orden. Diagnóstico es adaptativo: 40 preguntas propias en 10 competencias, autopercepción antes de cada tema y cinco afirmaciones de cierre, retroalimentación con la opción correcta en verde y la elegida en rojo, clasificación de la especificación 03_01 y margen beta-binomial orientativo. Exige el perfil completado. Perfil reúne cuenta, insignias, perfil académico y preferencia de movimiento con tres niveles. El asistente del perfil usa la mascota de `diagnostic.js` (`guideMascot`) en un globo de diálogo con barra de progreso. El banner utiliza 50 ambientes decorativos locales. Inicio muestra «Continuar lección» solo con actividad previa, progreso por lenguaje e insignias recientes. Las vistas muestran objetivo y una acción «← Volver a…» según el historial de navegación.

## Ejecución y comprobación

Desde la raíz:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Abre `http://127.0.0.1:8000/`. La aplicación carga sus recursos localmente. Bajo `file://` se puede consultar material y editar borradores. Para ejecutar Python dentro del Laboratorio se necesita HTTP. Usa otra terminal para las pruebas:

```powershell
node --test
python -X utf8 -B tests/academy_browser.py
python -X utf8 -B tests/worlds_browser.py
```

Las pruebas de navegador usan el Playwright y el Chromium instalados en el entorno de desarrollo. Crean un servidor temporal y contextos de navegador aislados. La prueba de mundos cubre autoplay, preferencia guardada, movimiento reducido, trazado a seis anchuras, tabulación y recursos de Go y Rust. [Capturas de los mundos](design/worlds-polish/index.html) y [recorrido visual actualizado](design/academia-actual/index.html).

## Módulos

| Área | Archivos principales y responsabilidad |
| --- | --- |
| Inicio y navegación | `index.html`, `assets/js/app.js`, `studio.js` y `studio-navigation.js` coordinan vistas, foco, scroll y métricas. |
| Contenido | `heritage.js` conserva el catálogo histórico y su orden. `academy.js`, `curriculum.js`, `unit-examples.js`, `diagnostic-bank.js` y `problems.js` definen rutas, lecciones, preguntas y ejercicios. |
| Mapas y actividades | `worlds.js`, `station-trail.js`, `course.js` y `unit-work.js`. El trazado SVG se recalcula desde los centros de los iconos con ResizeObserver. El orden del DOM determina la navegación por teclado. |
| Biblioteca y práctica | `library.js`, `diagnostic.js`, `lab-browser.js` y `laboratory.js`. `owner-catalog.js`, `leetcode-guides.js` y `practice-catalog.js` relacionan retos, variantes y materiales originales. |
| Ejecución | `runtime.js`, `assets/runtime/sandbox.html` y `execute.js`. Pyodide 0.27.7 local, iframe de origen opaco, Worker por ejecución y política de red restrictiva. Límite de cuatro segundos de ejecución y 16 KiB de salida. |
| Perfil y datos | `profile.js`, `study-session.js` y `storage.js`. La edición del perfil usa el mismo mecanismo de validación y guardado que el progreso. |
| Experiencia guiada | `smart-diagnostic.js` (banco y motor adaptativo), `badges.js` (insignias derivadas), `code-editor.js` (editor ligero), `account.js` (formularios de cuenta sin servidor) y `assets/css/experience.css`, que se carga al final. |

Los nombres de archivo sin prefijo de la tabla pertenecen a `assets/js/`, salvo `execute.js`, que está en `assets/runtime/`.

## Persistencia y limitaciones

La clave académica es `miRoadmapProgramacionV1`. El respaldo JSON usa **esquema v3**. Conserva `checks`, `quizPassed`, `quizScores`, `diagnosis` y `notes` históricos, además de `profile`, `competencyAssessment`, `lessons`, `drafts`, `externalPractice` y `diagnosticAnswers`. Visitas, comprensión, borradores y comprobaciones manuales tienen significados diferentes. La importación valida versiones v1–v3 y preserva datos incompatibles. Las operaciones destructivas comprueban el estado antes y después de la confirmación. localStorage no garantiza atomicidad entre pestañas.

Las ejecuciones verificadas, lecturas declaradas y cursos declarados viven en la sesión. Al recargar pueden bajar los contadores derivados, aunque se recuperen los borradores y la última actividad. Para persistir estas evidencias se necesita aprobar su contrato. El mapa de SQL existe, pero SQL no figura entre las opciones históricas del perfil v3.

La preferencia visual se guarda aparte en `miRoadmap.preferencias.movimiento`: `on` (Siempre), `off` (Desactivadas) o ausente (Automático, que sigue al sistema). `html[data-motion]` vale `full`, `gentle` u `off`; con `gentle` solo hay fundidos. Si el navegador bloquea el almacenamiento, el ajuste funciona durante la sesión. Exportar o importar el progreso académico conserva su formato.

## Referencias y trabajo pendiente

- Las decisiones visuales están en [DESIGN_SYSTEM.md](design/DESIGN_SYSTEM.md) y las [20 reglas de interfaz](design/UI_UX_RULES.md). Los estilos están en `assets/css/`, los paisajes en `assets/img/worlds/` y los iconos, el favicon y la licencia de Devicon en `assets/icons/`. SQL usa un pictograma propio de base de datos.
- El catálogo fuente de LeetCode está en [leetcode_catalog.json](catalogs/leetcode_catalog.json). `tools/sync-leetcode.cjs` regenera su proyección para el navegador. Mantén los identificadores, el orden y las variantes.
- [04B](catalogs/KNOWLEDGE_LIBRARY.md) contiene el inventario y la propuesta SQLite FTS5. La colección del propietario está en `C:\Personal\Books-Collection-main`. Se inventariaron 174 archivos PDF/EPUB, 162 distintos por huella. El índice de texto sigue pendiente. Los originales y los índices protegidos se mantienen fuera del repositorio público.
- El siguiente agente puede ampliar los currículos de Go, Rust, JavaScript y SQL. Antes de modificar actividades vinculadas a progreso, revisa las especificaciones en `docs/specifications/` y los contratos de `storage.js`.
- 04C tiene un primer banco de 40 preguntas; falta ampliarlo hacia unas 122 y añadir rúbricas de código. 04D solo tiene la interfaz de acceso con validación local, identificada como diseño propio: el servidor, la autenticación administrada y Neon requieren aprobación. 04E (revisor de código) está pendiente. Los dos nodos Figma de acceso siguen sin verificar.
- `tools/landscapes.py` regenera Valle, Ríos y puentes, Cañón y Costa con semillas fijas (`python tools/landscapes.py --out <carpeta>` para revisarlos antes de sobrescribir). `tests/experience.test.js` cubre el banco y el motor del diagnóstico, la validación de la cuenta y el escapado del editor. El historial de decisiones está en [CHANGELOG.md](../CHANGELOG.md).
