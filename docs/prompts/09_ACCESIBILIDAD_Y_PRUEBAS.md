# 09 — Accesibilidad, seguridad básica y pruebas de regresión

Haz una revisión profesional del producto sin cambiar innecesariamente su identidad visual.

## Accesibilidad
- HTML semántico, títulos jerárquicos, etiquetas para formularios y botones con nombres claros.
- Navegación completa por teclado y foco visible.
- Contraste suficiente, zoom, reflow en móvil y soporte de `prefers-reduced-motion`.
- Mensajes de error y éxito comprensibles; no depender solo del color.
- `aria-*` solo cuando haga falta; preferir HTML nativo correcto.
- Diálogos, menús, pestañas y contenido dinámico con gestión correcta de foco.

## Calidad y seguridad
- Validación de importaciones JSON y entradas de usuario.
- Ningún secreto o clave API en frontend.
- Ningún `eval` o `new Function`.
- Enlaces externos seguros.
- Manejo de errores de almacenamiento, ausencia de datos y modo offline.
- Evitar dependencias innecesarias.

## Pruebas
Primero crea una lista de flujos críticos: onboarding, marcar/ desmarcar un tema, contestar un quiz, guardar nota, exportar, importar y recuperar progreso después de recargar. Añade flujos de los módulos nuevos que existan.

Propón pruebas automatizadas. Puedes evaluar Playwright para pruebas end-to-end, pero explica instalación y configuración antes de añadirlo. Aísla el almacenamiento de prueba para que las pruebas no borren mis datos reales.

Prueba desktop y móvil, errores de consola, enlaces, teclado y estados vacíos. Entrega un informe con:
- Hallazgos críticos/importantes/menores.
- Archivo y ubicación del problema.
- Evidencia o pasos para reproducir.
- Correcciones realizadas.
- Pruebas ejecutadas y resultados reales.

No afirmes cumplimiento WCAG ni cobertura total sin evidencia. Actualiza README y CHANGELOG.
