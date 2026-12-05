# Changelog

## Iteración 3.1.2 — Perfil académico interactivo

- Inicio incorpora un asistente opcional de cuatro pasos con revisión editable. Se puede omitir, pausar, retomar y consultar con teclado.
- Las respuestas se guardan en `profile` mediante la persistencia v2 existente. El perfil se actualiza al importar o reiniciar el avance y avisa cuando los cambios solo están en memoria.
- Se añadieron pruebas del flujo, los límites de selección y la conservación del progreso educativo y la evaluación de competencias.

## Iteración 3.1.1 — Persistencia segura

- Se añadió el esquema v2 bajo la clave existente, con migración aditiva de los cinco campos v1 y valores iniciales vacíos para perfil y evaluación.
- La aplicación protege el contenido ilegible o incompatible, avisa cuando los cambios solo existen en memoria y permite exportarlos. Las importaciones modifican el avance después de validar y guardar el respaldo.
- Se validan las puntuaciones antes de importarlas y se muestran mediante texto del DOM. El mapa de inicio resalta únicamente la primera fase incompleta.
- Se incorporaron pruebas con almacenamiento simulado para migración, validación, recuperación, importación, exportación y reinicio.
- Tras la auditoría, importar y reiniciar requieren revisar los cambios de otras pestañas y confirmar el reemplazo de progreso existente. Si la copia vuelve a cambiar durante la confirmación, se cancela la operación.
- El primer fallo de guardado muestra un aviso visible además del mensaje persistente. Un fallo al generar o descargar un respaldo conserva el avance de la sesión.
- Se comprueban los pares históricos de puntuación y aprobación, el nivel de los perfiles completados y los 136 identificadores de los catálogos reales. Se publicaron las constantes de solo lectura y se añadió compatibilidad con un BOM UTF-8 inicial al importar.

## 1.0.0 — Entrega inicial del código fuente

- Se organizó la aplicación en HTML, CSS y JavaScript independientes.
- Se mantuvo el roadmap, diagnóstico, quizzes, plan semanal, ejercicios, recursos y seguimiento.
- Se incluyó una copia autónoma del HTML original en `backup/`.
- Se agregó documentación técnica y un prompt de contexto para continuar el desarrollo con Gemini.

## Migración a Google Antigravity
- Añadidas skills de workspace en `.agents/skills/`, ruta actual de Antigravity.
- Conservadas las skills antiguas en `.gemini/skills/` como respaldo.
- Actualizada la guía de Windows para la extensión oficial de VS Code y Antigravity CLI (`agy`).
- Añadida `MIGRACION_ANTIGRAVITY.md`.

## Sincronización documental (Google Antigravity)
- Actualizado `README.md` con la estructura real (`Mi_Roadmap_Gemini_Ready/`), la carpeta `docs/`, la diferenciación entre `.agents/skills/` (skills principales) y `.gemini/skills/` (copias legacy), y ejemplos de ejecución local actualizados para VS Code + Live Server y Python en Windows/PowerShell.
- Actualizado `docs/README_KIT_IA.md` para reflejar el kit integrado en `docs/` (`docs/prompts/` y `docs/SKILLS_Y_RECURSOS.md`), el uso con Google Antigravity y la ubicación real de las skills principales y legacy.
- Actualizado `docs/SKILLS_Y_RECURSOS.md` para priorizar Google Antigravity (`GEMINI.md` y `.agents/skills/`), aclarar el estado legacy de `.gemini/skills/` y Gemini CLI para cuentas personales, y añadir enlaces oficiales de documentación de Antigravity.
