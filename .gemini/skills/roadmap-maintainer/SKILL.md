---
name: roadmap-maintainer
description: Mantiene y amplía la aplicación existente Mi Roadmap de Programación. Úsala al añadir funciones, refactorizar HTML/CSS/JavaScript, cambiar el guardado, actualizar documentación o corregir bugs, preservando siempre las funcionalidades y datos existentes.
---

# Roadmap Maintainer

1. Lee `README.md`, `PROJECT_CONTEXT.md`, `GEMINI_PROMPT.md` y `CHANGELOG.md`.
2. Inspecciona los archivos antes de asumir cómo funciona el proyecto.
3. Respeta la arquitectura actual HTML/CSS/JavaScript y la clave `miRoadmapProgramacionV1`.
4. Preserva `checks`, `quizPassed`, `quizScores`, `diagnosis` y `notes`. Toda modificación del esquema necesita migración compatible y exportación/importación verificadas.
5. Implementa una mejora por iteración. Evita reescrituras completas y dependencias innecesarias.
6. Distingue claramente entre funcionalidades existentes, propuestas y demostraciones simuladas.
7. No coloques secretos en el navegador y no ejecutes código de usuario con `eval` o `new Function`.
8. Antes de finalizar, informa archivos cambiados, pruebas realmente ejecutadas, limitaciones y pasos para probar manualmente.
9. Actualiza `CHANGELOG.md` y `README.md` cuando corresponda.
