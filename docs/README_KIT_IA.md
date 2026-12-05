# Kit de prompts y Agent Skills — Mi Roadmap de Programación

Este kit está integrado dentro del proyecto `Mi_Roadmap_Gemini_Ready` (en la carpeta `docs/`) para continuar el desarrollo con **Google Antigravity** (extensión de VS Code o CLI `agy`) sin reconstruir la aplicación desde cero.

## Cómo usarlo

1. Conserva un punto de recuperación en Git y exporta tu progreso actual desde el botón **Exportar** de la aplicación antes de cada mejora.
2. Abre la carpeta raíz `Mi_Roadmap_Gemini_Ready` en Visual Studio Code con la extensión oficial **Google Antigravity**, o inicia `agy` desde PowerShell dentro de esa carpeta (ver `CONFIGURACION_WINDOWS.md` y `MIGRACION_ANTIGRAVITY.md`).
3. Antigravity cargará automáticamente el contexto de `GEMINI.md` y las Agent Skills principales ubicadas en `.agents/skills/`.
4. Si trabajas paso a paso con el kit, usa `docs/prompts/00_PROMPT_MAESTRO.md` como referencia de contexto y ejecuta los prompts de `docs/prompts/` **uno por uno y en el orden sugerido**.
5. No implementes varias funciones en una sola petición. Verifica cada módulo (y revisa el `git diff`) antes de empezar el siguiente.

## Estructura real del proyecto

```text
Mi_Roadmap_Gemini_Ready/
├── index.html
├── assets/
│   ├── css/styles.css
│   └── js/app.js
├── backup/
│   └── roadmap_original_autonomo.html
├── .agents/skills/                      # Skills principales (Google Antigravity)
│   ├── roadmap-maintainer/SKILL.md
│   ├── learning-experience-designer/SKILL.md
│   └── frontend-quality-review/SKILL.md
├── .gemini/skills/                      # Copias legacy (compatibilidad/respaldo)
│   ├── roadmap-maintainer/SKILL.md
│   ├── learning-experience-designer/SKILL.md
│   └── frontend-quality-review/SKILL.md
├── docs/
│   ├── README_KIT_IA.md
│   ├── SKILLS_Y_RECURSOS.md
│   └── prompts/
│       ├── 00_PROMPT_MAESTRO.md
│       ├── 01_AUDITORIA_Y_PLAN.md
│       ├── 02_ONBOARDING_Y_UX.md
│       ├── 03_PLANIFICADOR_Y_SESIONES.md
│       ├── 04_TUTOR_IA.md
│       ├── 05_LABORATORIO_DE_CODIGO.md
│       ├── 06_RETOS_Y_EVALUACIONES.md
│       ├── 07_ESTADISTICAS_Y_REPASO.md
│       ├── 08_PORTAFOLIO_DE_PROYECTOS.md
│       └── 09_ACCESIBILIDAD_Y_PRUEBAS.md
├── .gitignore
├── GEMINI.md
├── MIGRACION_ANTIGRAVITY.md
├── CONFIGURACION_WINDOWS.md
├── README.md
├── PROJECT_CONTEXT.md
├── GEMINI_PROMPT.md
└── CHANGELOG.md
```

## Ubicación de las Agent Skills (principales vs. legacy)

- **Principales (`.agents/skills/`):** son las skills activas que descubre automáticamente **Google Antigravity**:
  - `roadmap-maintainer`
  - `learning-experience-designer`
  - `frontend-quality-review`
- **Copias legacy (`.gemini/skills/`):** copia de respaldo conservada por compatibilidad con instalaciones anteriores de Gemini CLI. No es la ruta principal de Antigravity; mantenla solo mientras necesites ese respaldo.

## Importante

- El proyecto actual es una aplicación estática en HTML, CSS y JavaScript vanilla.
- Su progreso vive en `localStorage` con la clave `miRoadmapProgramacionV1`.
- Los datos existentes incluyen `checks`, `quizPassed`, `quizScores`, `diagnosis` y `notes`.
- No hay actualmente backend, usuarios, sincronización entre dispositivos ni conexión real a Gemini.
- Las funciones nuevas deben añadirse sin perder el progreso guardado. Si cambia el formato, crea una migración y conserva exportación/importación.
- Para un tutor basado en Gemini, la clave API nunca debe estar en `assets/js/app.js`, `index.html`, variables del navegador ni repositorios públicos: debe permanecer en un servidor o servicio seguro.
- Un editor de código no debe ejecutar código arbitrario dentro de la página principal. Empieza con edición, guardado y copia; diseña la ejecución aislada como una fase aparte.

## Orden recomendado

1. Auditoría y plan de cambios.
2. Onboarding y experiencia de usuario.
3. Planificador, metas y sesiones de estudio.
4. Tutor IA (primero la interfaz y modo demostración; después integración segura).
5. Laboratorio de código.
6. Retos y evaluaciones.
7. Estadísticas y repaso espaciado.
8. Portafolio.
9. Auditoría final de accesibilidad, seguridad y pruebas.

Este orden es deliberado: primero se hace fácil de usar y se protege el progreso; después se agregan funciones más complejas.
