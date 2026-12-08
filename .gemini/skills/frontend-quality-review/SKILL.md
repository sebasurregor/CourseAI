---
name: frontend-quality-review
description: Revisa la calidad de la interfaz de Mi Roadmap de Programación. Úsala tras cambios visuales o funcionales para comprobar accesibilidad, responsive, navegación por teclado, estados de interfaz, seguridad básica y regresiones.
---

# Frontend Quality Review

## Inspección
- Verifica HTML semántico, encabezados, etiquetas, nombres accesibles y orden de foco.
- Prueba navegación solo con teclado y foco claramente visible.
- Revisa contraste, zoom, móvil, orientación y movimiento reducido.
- Comprueba estados vacíos, carga, éxito, error, confirmación y recuperación.
- Revisa que los botones y enlaces tengan acciones correctas.
- Revisa importaciones JSON, validación de datos y errores de almacenamiento.
- Comprueba que no existan secretos en el frontend ni ejecución dinámica de código de usuario.
- No añadas ARIA innecesario si HTML nativo resuelve el problema.

## Informe
Ordena los hallazgos por severidad. Para cada uno indica archivo/línea, impacto, cómo reproducir y solución mínima. Diferencia defectos comprobados de sugerencias. No declares cumplimiento WCAG o pruebas pasadas sin evidencia.

- Verifica la interfaz en escritorio y móvil con las [reglas de interacción y su comprobación de entrega](../../../docs/design/UI_UX_RULES.md) y los [tokens del sistema visual](../../../docs/design/DESIGN_SYSTEM.md).
