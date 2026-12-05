# Mi Roadmap de Programación — Proyecto editable

> **Inicio de sesión actualizado:** para cuentas Google personales utiliza Google Antigravity, no el antiguo inicio de sesión personal de Gemini CLI. Consulta primero `MIGRACION_ANTIGRAVITY.md` o `CONFIGURACION_WINDOWS.md`.

Aplicación web estática en español para organizar el aprendizaje de programación. Incluye roadmap por fases, diagnóstico, preguntas de comprobación, plan semanal, ejercicios, biblioteca de recursos y seguimiento del progreso.

## 1. Estructura

```text
Mi_Roadmap_Gemini_Ready/
├── index.html                           # Estructura y contenido de la interfaz
├── assets/
│   ├── css/
│   │   └── styles.css                   # Diseño visual y responsive
│   └── js/
│       └── app.js                       # Datos, navegación, preguntas y progreso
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

No necesita Node.js, compilación, base de datos ni instalación de dependencias.

**Opción 1 (recomendada): Visual Studio Code + Live Server**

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

- Cambiar colores, espaciados, tarjetas y diseño adaptable: `assets/css/styles.css`.
- Cambiar fases, temas, criterios, preguntas, ejercicios, libros, cursos y enlaces: `assets/js/app.js`.
- Cambiar la estructura de la página, menús o contenedores: `index.html`.
- Consultar la versión autónoma original: `backup/roadmap_original_autonomo.html`.

En `assets/js/app.js`, busca las constantes y arreglos principales como `phases`, `weeks`, `exercises`, `books`, `platforms`, `skillshare`, `languages` y `specializations`.

## 5. Cómo se guarda el avance

El proyecto utiliza `localStorage` del navegador con la clave:

```text
miRoadmapProgramacionV1
```

El avance se guarda en el navegador y perfil donde se utiliza. No se sincroniza automáticamente entre equipos ni entre navegadores. Usa los botones **Exportar** e **Importar** de la aplicación para crear y restaurar una copia JSON de tu progreso.

Antes de realizar cambios grandes en la lógica de guardado, conserva una copia del JSON exportado y mantén compatibilidad con los campos existentes (`checks`, `quizPassed`, `quizScores`, `diagnosis` y `notes`). Si cambias el esquema, implementa una migración para no perder el progreso anterior.

## 6. Recomendaciones para mejorar el proyecto

1. Haz una copia de seguridad (commit en Git y exportación JSON desde la app) antes de cada cambio importante.
2. Cambia una funcionalidad a la vez y prueba el resultado en el navegador.
3. Mantén la aplicación funcional sin conexión, salvo los enlaces externos a recursos.
4. No pongas contraseñas, claves privadas ni tokens en HTML o JavaScript del navegador.
5. Valida siempre las importaciones JSON y no ejecutes código recibido en archivos de progreso.
6. Si quieres que el progreso se sincronice entre equipos, será necesario diseñar más adelante un backend y autenticación; `localStorage` por sí solo no lo permite.

## 7. Comprobaciones realizadas en la entrega inicial

- Se separaron los bloques CSS y JavaScript del HTML en archivos independientes.
- Se comprobó la sintaxis de JavaScript con `node --check`.
- No se requiere instalar paquetes para ejecutar la versión actual.

