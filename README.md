# Mi Roadmap de Programación — Proyecto editable

> **Inicio de sesión actualizado:** para cuentas Google personales utiliza Google Antigravity, no el antiguo inicio de sesión personal de Gemini CLI. Consulta primero `MIGRACION_ANTIGRAVITY.md` o `CONFIGURACION_WINDOWS.md`.

Plataforma en español con cinco vistas educativas, **Cuenta** y **Perfil**. En **Aprender** recorres 25 lecciones interactivas (17 de Python, cuatro de JavaScript y cuatro de SQL) y exploras ocho unidades con sus objetivos semanales. **Laboratorio** ofrece 78 talleres originales con casos de prueba, **Diagnóstico** se adapta a tus respuestas con un banco de 120 preguntas y contrasta comprensión con autopercepción, y **Biblioteca** filtra los recursos por categoría, lenguaje y tema.

Cada unidad tiene un mundo ilustrado con ocho estaciones. Inicio recorre 50 paisajes automáticamente. En el mapa puedes desplegar el selector para cambiar de lenguaje. Para iniciar el diagnóstico, finaliza tu perfil y elige «Empezar diagnóstico». En Perfil eliges cómo se mueven las animaciones (Automático, Siempre o Desactivadas), consultas tus insignias y ajustas tus preferencias académicas. Los talleres separan enunciado, programación y evaluación: el editor queda arriba, la terminal debajo y las pistas se abren con la bombilla. Python y JavaScript se ejecutan en el navegador; SQL, en el servidor local. Los retos externos conservan su seguimiento declarado.

Con el servidor local opcional se activan las cuentas con guardado en la nube, la ejecución de SQL, el **Tutor IA** con Ollama y las citas de tu biblioteca personal. Paso a paso en [docs/CUENTAS_Y_OLLAMA.md](docs/CUENTAS_Y_OLLAMA.md).

El [inventario bibliográfico y la propuesta FTS5](docs/catalogs/KNOWLEDGE_LIBRARY.md) corresponden a la colección local del propietario. Su índice privado se crea en el equipo con `npm run library:index` y nunca se publica.

## 1. Estructura

```text
Mi_Roadmap_Gemini_Ready/
├── index.html                           # Estructura y contenido de la interfaz
├── assets/
│   ├── css/
│   │   ├── styles.css                   # Estilos base y vistas de estudio
│   │   ├── studio.css                   # Aprender, Laboratorio, Diagnóstico y Biblioteca
│   │   └── design.css                   # Tokens, navegación, Inicio y perfil
│   ├── img/relieve.svg                  # Ilustración de la siguiente actividad
│   └── js/
│       ├── storage.js                   # Esquema, migración y acceso al progreso local
│       ├── profile.js                   # Asistente y revisión del perfil académico
│       ├── curriculum.js, problems.js   # Lecciones, preguntas y ejercicios originales
│       ├── study-session.js             # Evidencias y borradores de aprendizaje v3
│       ├── studio-navigation.js          # Transiciones, foco y posición de lectura
│       ├── studio.js y módulos de vista # Integración y renderizado de los talleres
│       ├── runtime.js                   # Ejecución de Python, JavaScript y SQL
│       ├── account*.js                  # Sección Cuenta, reglas y cliente del servidor
│       ├── tutor.js, tutor-core.js      # Tutor IA (interfaz y reglas puras)
│       ├── lesson-depth.js              # «Profundiza con tus libros» por lección
│       └── app.js                       # Datos, navegación, preguntas y progreso
├── assets/runtime/                      # Sandbox aislado: execute.js (Python) y execute-js.js
├── server/                              # Servidor local opcional (cuentas, SQL, IA, biblioteca)
├── tools/dev-db.mjs, library-index.mjs  # Configuración local y creación del índice privado
├── tests/                               # Pruebas de Node (node --test) y de navegador
├── package.json, .env.example           # Dependencias del servidor y plantilla sin secretos
├── backup/
│   └── roadmap_original_autonomo.html   # Copia independiente de la versión inicial
├── .agents/
│   └── skills/                          # Skills principales para Google Antigravity
│       ├── roadmap-maintainer/SKILL.md
│       ├── learning-experience-designer/SKILL.md
│       └── frontend-quality-review/SKILL.md
├── .gemini/
│   └── skills/                          # Copias legacy de compatibilidad/respaldo
│       ├── roadmap-maintainer/SKILL.md
│       ├── learning-experience-designer/SKILL.md
│       └── frontend-quality-review/SKILL.md
├── docs/
│   ├── README_KIT_IA.md                 # Guía del kit de prompts y skills
│   ├── SKILLS_Y_RECURSOS.md             # Guía de skills externas y recursos técnicos
│   └── prompts/                         # Prompts incrementales (00 a 09)
├── .gitignore
├── GEMINI.md                            # Contexto persistente para Google Antigravity
├── MIGRACION_ANTIGRAVITY.md
├── CONFIGURACION_WINDOWS.md
├── README.md
├── PROJECT_CONTEXT.md
├── GEMINI_PROMPT.md
└── CHANGELOG.md
```

## 2. Cómo ejecutarlo

La academia estática no necesita compilación, base de datos ni dependencias. Las lecciones, el Laboratorio de Python y JavaScript, el diagnóstico y el guardado local funcionan con cualquiera de las opciones 1 y 2.

**Opción completa: servidor local (Node.js 22.13 o posterior)**

Añade cuentas, ejecución de SQL, Tutor IA y tu biblioteca personal:

```powershell
npm install
npm run db:local
npm start
```

Después abre `http://localhost:8787`. La guía [CUENTAS_Y_OLLAMA.md](docs/CUENTAS_Y_OLLAMA.md) explica cada función y cómo conectar Ollama paso a paso.

**Opción 1: Visual Studio Code + Live Server**

1. Abre la carpeta raíz `Mi_Roadmap_Gemini_Ready` en Visual Studio Code.
2. Instala la extensión **Live Server** si todavía no la tienes.
3. Haz clic derecho en `index.html` y selecciona **Open with Live Server**.
4. Se abrirá una dirección local en tu navegador, normalmente `http://127.0.0.1:5500`.

**Opción 2: Servidor local con Python (Windows / PowerShell)**

Desde PowerShell situado dentro de la carpeta raíz `Mi_Roadmap_Gemini_Ready`, ejecuta:

```powershell
python -m http.server 8000
```

Si en Windows el comando `python` no responde pero tienes el lanzador de Python instalado, usa:

```powershell
py -m http.server 8000
```

Después abre `http://localhost:8000` en tu navegador. Para detener el servidor, pulsa `Ctrl + C` en la terminal.

> **Nota sobre `file://`:** puedes abrir `index.html` directamente con Chrome o Edge, pero en algunos navegadores `localStorage` funciona de forma más consistente cuando se sirve desde `http://localhost` o `http://127.0.0.1` (Live Server o Python).

## 3. Desarrollo asistido con Google Antigravity y Agent Skills

Este proyecto está configurado para trabajarse con **Google Antigravity** (extensión oficial en VS Code o Antigravity CLI `agy`). Consulta `MIGRACION_ANTIGRAVITY.md` y `CONFIGURACION_WINDOWS.md` para la instalación y el inicio de sesión con cuenta Google personal.

- **Contexto persistente:** `GEMINI.md` en la raíz del proyecto enlaza con `PROJECT_CONTEXT.md` y `GEMINI_PROMPT.md` y es leído automáticamente por Antigravity.
- **Skills principales (`.agents/skills/`):** ubicación activa que Google Antigravity detecta automáticamente al abrir la carpeta raíz:
  - `roadmap-maintainer` (`.agents/skills/roadmap-maintainer/SKILL.md`): mantenimiento, evolución incremental y preservación del almacenamiento local.
  - `learning-experience-designer` (`.agents/skills/learning-experience-designer/SKILL.md`): diseño pedagógico de onboarding, lecciones, quizzes, ejercicios y tutoría.
  - `frontend-quality-review` (`.agents/skills/frontend-quality-review/SKILL.md`): revisión de accesibilidad, teclado, responsive, estados de interfaz y seguridad básica.
- **Copias legacy (`.gemini/skills/`):** réplica exacta conservada únicamente como respaldo y compatibilidad con herramientas anteriores basadas en Gemini CLI. Las ediciones futuras deben priorizar `.agents/skills/` (y sincronizar `.gemini/skills/` solo mientras se decida mantener ese respaldo).
- **Prompts guiados:** los pasos de evolución incremental están en `docs/prompts/` (`00_PROMPT_MAESTRO.md` a `09_ACCESIBILIDAD_Y_PRUEBAS.md`) y se explican en `docs/README_KIT_IA.md`.

## 4. Dónde modificar cada cosa

- Para ajustar Inicio, navegación y perfil, consulta el [sistema visual](docs/design/DESIGN_SYSTEM.md) y edita los tokens en `assets/css/soft-light.css`. Para las vistas de aprendizaje, edita `assets/css/studio.css`.
- Cambiar fases, temas, criterios, preguntas, ejercicios, libros, cursos y enlaces: `assets/js/heritage.js`.
- Cambiar la estructura de la página, menús o contenedores: `index.html`.
- Consultar la versión autónoma original: `backup/roadmap_original_autonomo.html`.

En `assets/js/heritage.js`, busca las constantes y arreglos principales como `phases`, `weeks`, `exercises`, `books`, `platforms`, `skillshare`, `languages` y `specializations`.

Las lecciones nuevas viven en `assets/js/curriculum.js` y los problemas en `assets/js/problems.js`. El Laboratorio ejecuta Python con Pyodide 0.27.7 servido desde el proyecto y JavaScript con el motor del navegador, ambos mediante HTTP. Cada ejecución usa un Worker nuevo en un iframe de origen opaco con conexiones bloqueadas; el código del estudiante nunca pasa por `eval`. El límite del programa es de 4 segundos y 16 KiB de salida. SQL se ejecuta en el servidor local con SQLite en memoria, sin ATTACH ni PRAGMA y con un límite de 3 segundos. Bajo `file://` puedes editar y comparar manualmente. Completar una lección requiere revisar sus actividades, declarar la lectura, responder y predecir correctamente y superar los casos del reto en su lenguaje.

El Laboratorio incluye 50 actividades de LeetCode agrupadas en cinco categorías y 44 ejercicios originales: 12 de Python, 16 de JavaScript y 16 de SQL. Los filtros actúan sobre el catálogo completo y cada página muestra hasta seis resultados. Cada ficha enlaza su problema y playlist. La dificultad publicada en LeetCode y el nivel pedagógico del taller aparecen por separado. Los borradores de Python y JavaScript son plantillas locales.

La selección y el orden proceden de [leetcode_catalog.json](docs/catalogs/leetcode_catalog.json). Si se actualiza, regenera la proyección compatible con `file://` mediante `node tools/sync-leetcode.cjs`. El material didáctico propio está en `assets/js/leetcode-guides.js`. Las variantes comparten la fuente y tienen progreso independiente.

La Biblioteca y las lecciones enlazan los repositorios complementarios. En la raíz y el README consultados de ambos no se identificó una licencia explícita para reutilizar su contenido. La aplicación utiliza atribución y enlaces. [Compile N Run](https://github.com/Compile-N-Run/Compile-N-Run) · [LeetCode Exercises de MaycolMD](https://github.com/MaycolMD/LeetCode_Exercises)

## 5. Cómo se guarda el avance

Los respaldos v4 incluyen las lecciones visitadas y su última actividad, las evidencias de comprensión, las respuestas del diagnóstico, los borradores separados por actividad y lenguaje, los casos manuales y el estado de práctica declarado. Visitar un paso permite retomarlo. Desde v4 también se guardan los ejercicios verificados (con el código que superó los casos), las lecturas y los cursos declarados, que antes se perdían al recargar.

El proyecto utiliza `localStorage` del navegador con la clave:

```text
miRoadmapProgramacionV1
```

El avance se guarda en el navegador y perfil donde se utiliza. Para llevarlo a otro equipo, inicia sesión en **Cuenta** con el servidor local: antes de sincronizar verás una revisión para elegir qué avance conservar, sin sobrescrituras silenciosas. Sin cuenta, abre **Respaldos** y elige **Exportar avance** o **Importar respaldo** para crear o restaurar una copia JSON de tu progreso.

La carga conserva los campos históricos de v1, v2 y v3 y migra en memoria. Los mapas nuevos comienzan vacíos. La primera escritura se hace al guardar una acción del estudiante. **Exportar** descarga el avance actual de la sesión, incluso si el último guardado falló.

**Importar** acepta respaldos completos v1 (sin versión o con versión 1), v2, v3 y v4, incluido JSON con una marca UTF-8 inicial (BOM). Cada quiz intentado debe tener puntuación y aprobación concordantes, como los guardaba v1. Un archivo inválido se rechaza antes de pedir confirmación. Si el avance guardado resulta ilegible o incompatible, la copia original queda protegida hasta que confirmes su reemplazo o reinicio.

Si dos pestañas comparten el avance, **Importar** y **Reiniciar** comprueban la copia antes de pedir confirmación y vuelven a leerla antes de escribir o borrar. Si cambió durante la confirmación, la operación se cancela y debes revisar la copia otra vez. La última lectura y la escritura son operaciones separadas en `localStorage`. Si ves un aviso de conflicto o de fallo de guardado, usa **Exportar antes de recargar o cerrar** para conservar los cambios que solo están en memoria. Si falla la descarga, mantén abierta la pestaña para reintentar.

La compatibilidad con v1 es hacia delante. El importador antiguo solo copia los cinco campos originales y pierde los campos nuevos al restaurar un respaldo v2. Conserva una exportación v4 antes de usar una copia antigua. En `file://`, el acceso al almacenamiento depende del navegador. Si cambias de archivo, dirección o puerto, usa exportación e importación para trasladar el avance.

Para futuras integraciones, consulta `window.RoadmapApp.storage.constants`. El objeto y sus listas son de solo lectura. El perfil admite hasta dos de los cinco objetivos de `GOALS` y requiere nivel declarado para marcarlo como completado. La duración opcional se guarda en minutos como `30`, `45`, `60`, `75` o `null`, con 45 y 60 como opciones independientes. En esta iteración las respuestas de competencias se validan por su estructura y conservan sus identificadores hasta que exista el banco versionado.

### Mi perfil académico

En **Inicio → Mi perfil académico**, puedes configurar u omitir el perfil. Los cuatro pasos recogen el nivel que declaras, tus lenguajes y prioridades, hasta dos objetivos y tu disponibilidad. Elegir un lenguaje deja su experiencia en «No estoy seguro» hasta que indiques otra opción. Las prioridades y los tiempos pueden quedar sin definir.

Las respuestas se guardan al elegirlas. **Más opciones → Continuar más tarde** cierra el asistente. Al reabrirlo, retoma el primer bloque sin responder o muestra la revisión si todos tienen respuesta. Los bloques opcionales pueden seguir vacíos. Solo se guarda el perfil, sin registrar el número de paso.

En la revisión, **Editar** abre el bloque elegido y **Revisar perfil** vuelve al resumen. **Finalizar perfil** requiere nivel declarado. Después puedes consultar y editar el perfil desde el mismo punto de Inicio. Si cambias una respuesta, vuelve a quedar como borrador hasta que finalices otra vez. El perfil describe tus preferencias y tu experiencia declarada. La evaluación de competencias es independiente.

### Pruebas de persistencia y perfil

Desde la raíz, ejecuta la suite con el comando siguiente. Se verificó con Node.js v25.6.1 y su ejecutor integrado de pruebas.

```powershell
npm test
```

La suite usa datos sintéticos, un almacenamiento en memoria, bases de datos temporales y un Ollama simulado: no necesita cuentas reales ni descargar modelos. Para probar la interfaz, abre la aplicación en un perfil de navegador de prueba, marca una actividad, escribe una nota, recarga y comprueba que ambas persisten. Exporta el JSON, confirma un reinicio e importa la copia para verificar la restauración.

## 6. Recomendaciones para mejorar el proyecto

1. Haz una copia de seguridad (commit en Git y exportación JSON desde la app) antes de cada cambio importante.
2. Cambia una funcionalidad a la vez y prueba el resultado en el navegador.
3. Mantén la aplicación funcional sin conexión, salvo los enlaces externos a recursos.
4. No pongas contraseñas, claves privadas ni tokens en HTML o JavaScript del navegador.
5. Valida siempre las importaciones JSON y no ejecutes código recibido en archivos de progreso.
6. Guarda las credenciales solo en `.env` (nunca en el repositorio) y pide autorización antes de activar servicios externos como Neon, un proveedor de correo o un modelo remoto.

## 7. Comprobaciones realizadas en la entrega inicial

- Se separaron los bloques CSS y JavaScript del HTML en archivos independientes.
- Se comprobó la sintaxis de JavaScript con `node --check`.
- La versión estática sigue sin requerir paquetes; solo el servidor local opcional usa `npm install`.

