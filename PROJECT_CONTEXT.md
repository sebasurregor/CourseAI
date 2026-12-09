# Contexto del proyecto

## Propósito

Este proyecto es un espacio personal de estudio para un estudiante universitario de Ingeniería de Sistemas que quiere desarrollar fundamentos sólidos de programación, autonomía para resolver problemas y criterio para construir software.

No es solamente un curso de Python. La ruta integra fundamentos transferibles y práctica con Python y JavaScript, con opciones posteriores para Go, Rust, desarrollo web, datos e IA, ciberseguridad, sistemas y DevOps.

> Este documento conserva el contexto inicial. Consulta el [brief vigente](docs/MASTER_PRODUCT_BRIEF.md) y el [estado del desarrollo](docs/PROJECT_HANDOFF.md) para decisiones y capacidades actuales.

## Contenido de la entrega inicial

- Página de inicio con indicadores de progreso y recomendación de siguiente paso.
- Roadmap de 8 fases desplegables.
- Temas y criterios marcables mediante casillas.
- Proyecto de validación por fase.
- Preguntas de comprobación por fase; el quiz se aprueba con al menos 2 respuestas correctas de 3.
- Plan de 12 semanas.
- Banco de 26 ejercicios con filtros y búsqueda.
- Diagnóstico inicial.
- Recursos, libros, plataformas, Skillshare y rutas opcionales de Go y Rust.
- Notas personales.
- Exportación e importación de progreso JSON y reinicio.
- Diseño adaptable a pantallas pequeñas.

## Criterios pedagógicos

1. Priorizar fundamentos de lógica y resolución de problemas antes de acumular lenguajes.
2. Cada tema debe conectarse con ejercicios o un proyecto observable.
3. Avanzar por dominio demostrado, no por promesas de aprender un lenguaje en un número fijo de días.
4. Explicar conceptos con lenguaje sencillo sin eliminar los términos técnicos importantes.
5. La IA debe ser apoyo: orientar, dar pistas, explicar errores y revisar decisiones, no sustituir toda la práctica independiente.
6. Evitar abrumar: mostrar el siguiente paso y revelar contenido progresivamente.
7. Separar recursos esenciales de lecturas opcionales y avanzadas.

## Decisiones técnicas de la entrega inicial

- Aplicación estática: HTML, CSS y JavaScript vanilla.
- Sin frameworks ni dependencias externas obligatorias.
- El progreso usa `localStorage`.
- Exportación e importación mediante JSON local.
- Datos pedagógicos y recursos declarados en `assets/js/app.js`.
- No existe backend, cuenta de usuario, sincronización ni almacenamiento en la nube.

## Limitaciones conocidas que deben respetarse

- El avance no se comparte automáticamente entre dispositivos.
- Las valoraciones, precios, duración o disponibilidad de cursos externos pueden cambiar; verificar antes de presentar esos datos como actuales.
- El contenido es una ruta orientativa, no una certificación de dominio profesional.
- Los enlaces externos deben abrirse de forma segura (`rel="noopener"` cuando se use `target="_blank"`).

## Prioridades de evolución sugeridas

1. Mejorar accesibilidad (teclado, contraste, foco visible y etiquetas para lectores de pantalla).
2. Añadir búsqueda global y filtros por lenguaje, nivel y duración.
3. Añadir revisión espaciada y un registro de sesiones de estudio.
4. Permitir notas por fase y por ejercicio.
5. Crear objetivos semanales configurables y un resumen de avance.
6. Añadir proyectos con requisitos, entregables, pistas y rúbricas de evaluación.
7. Implementar migración/versionado del esquema de progreso JSON.
8. Solo si se necesita sincronización multidispositivo, diseñar backend y autenticación.
