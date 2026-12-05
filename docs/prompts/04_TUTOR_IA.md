# 04 — Tutor de programación con IA

Quiero un módulo llamado **Tutor de estudio** que ayude a entender conceptos y resolver ejercicios sin reemplazar el razonamiento del estudiante.

## Experiencia del tutor
- La persona elige un tema o ejercicio y su nivel.
- Puede pedir: “Explícame desde cero”, “Hazme preguntas”, “Dame una pista”, “Revisa mi razonamiento” o “Explícame este error”.
- El tutor pregunta una cosa a la vez y adapta la explicación a nivel principiante o intermedio.
- En ejercicios, usa pistas escalonadas: (1) orientar sin revelar, (2) recordar el concepto, (3) sugerir pseudocódigo, (4) explicar una solución completa solo cuando se pida.
- Cuando revise una respuesta, identifica qué está bien, qué falta y cuál sería el siguiente paso.
- Finaliza cada sesión con un resumen breve y 1–3 conceptos para repasar.
- Incluye botones para copiar la explicación y guardar una nota.
- Añade aviso de que la IA puede equivocarse y anima a contrastar conceptos con documentación oficial.

## Implementación por etapas
**Etapa A:** construye la interfaz y un modo de demostración local con respuestas predefinidas claramente identificadas como demostración. La app debe seguir funcionando si no hay conexión.

**Etapa B:** antes de conectar Gemini, presenta una arquitectura segura. La clave API nunca debe incluirse en `index.html`, `app.js`, localStorage, variables públicas, repositorio ni archivos enviados al navegador. Usa un backend o función de servidor con secretos de entorno, límites de uso, validación del tamaño de entrada, manejo de errores y política de privacidad. No guardes conversaciones completas por defecto; permite al usuario decidir qué resumen guardar.

No implementes la Etapa B hasta explicar opciones de backend, costes posibles, protección de datos y despliegue. Pide mi aprobación para elegir el servicio. No simules una conexión real a Gemini.

## Reglas
- No envíes información personal ni datos de otros estudiantes.
- No dejes que la IA complete todos los ejercicios automáticamente.
- No muestres una respuesta inventada como si fuera verificada.
- Incluye límite de caracteres y estados de carga/error/reintento.
- Prueba la interfaz sin conexión y el modo de demostración.
