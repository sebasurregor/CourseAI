# Kit de prompts y Agent Skills — Mi Roadmap de Programación

Este kit acompaña al proyecto `roadmap_programacion_proyecto`. Está pensado para continuar el desarrollo con Gemini u otro asistente de programación sin reconstruir la aplicación desde cero.

## Cómo usarlo

1. Descomprime este ZIP.
2. Conserva una copia de seguridad de tu proyecto y exporta tu progreso actual desde la aplicación.
3. Copia la carpeta `prompts/` y el archivo `SKILLS_Y_RECURSOS.md` dentro o junto a la carpeta del proyecto.
4. Abre la carpeta del proyecto en el asistente de programación que utilices.
5. Primero pega `prompts/00_PROMPT_MAESTRO.md` o úsalo como contexto. Después ejecuta los prompts de implementación **uno por uno y en el orden sugerido**.
6. No implementes seis funciones en una sola petición. Verifica cada módulo antes de empezar el siguiente.

## Estructura recomendada

```text
roadmap_programacion_proyecto/
├── index.html
├── assets/css/styles.css
├── assets/js/app.js
├── README.md
├── PROJECT_CONTEXT.md
├── GEMINI_PROMPT.md
├── CHANGELOG.md
├── prompts/
│   ├── 00_PROMPT_MAESTRO.md
│   ├── 01_AUDITORIA_Y_PLAN.md
│   ├── 02_ONBOARDING_Y_UX.md
│   ├── 03_PLANIFICADOR_Y_SESIONES.md
│   ├── 04_TUTOR_IA.md
│   ├── 05_LABORATORIO_DE_CODIGO.md
│   ├── 06_RETOS_Y_EVALUACIONES.md
│   ├── 07_ESTADISTICAS_Y_REPASO.md
│   ├── 08_PORTAFOLIO_DE_PROYECTOS.md
│   └── 09_ACCESIBILIDAD_Y_PRUEBAS.md
└── .gemini/skills/
    ├── roadmap-maintainer/SKILL.md
    ├── learning-experience-designer/SKILL.md
    └── frontend-quality-review/SKILL.md
```

## Importante

- El proyecto actual es una aplicación estática en HTML, CSS y JavaScript vanilla.
- Su progreso vive en `localStorage` con la clave `miRoadmapProgramacionV1`.
- Los datos existentes incluyen `checks`, `quizPassed`, `quizScores`, `diagnosis` y `notes`.
- No hay actualmente backend, usuarios, sincronización entre dispositivos ni conexión real a Gemini.
- Las funciones nuevas deben añadirse sin perder el progreso guardado. Si cambia el formato, crea una migración y conserva exportación/importación.
- Para un tutor basado en Gemini, la clave API nunca debe estar en `app.js`, `index.html`, variables del navegador ni repositorios públicos: debe permanecer en un servidor o servicio seguro.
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
