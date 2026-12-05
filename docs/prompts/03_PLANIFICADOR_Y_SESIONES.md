# 03 — Planificador, metas y registro de sesiones

Añade un módulo llamado **Mi estudio** que ayude a organizar el trabajo universitario y el aprendizaje independiente.

## Funciones
- Crear metas semanales con nombre, tema, fecha objetivo y estado.
- Crear sesiones de estudio con fecha, tema, lenguaje, duración, actividad realizada y una reflexión breve: “¿Qué entendí?” y “¿Qué debo repasar?”.
- Permitir editar y eliminar registros, con confirmación cuando sea necesario.
- Mostrar una vista semanal sencilla y una lista de próximas tareas. No hace falta integrar Google Calendar.
- Incluir objetivos sugeridos configurables, sin imponer una rutina fija.
- Ofrecer un temporizador opcional de enfoque que el usuario inicia y detiene manualmente. No inventes duración si el usuario no lo usa.
- Permitir filtrar por Python, JavaScript, algoritmos, universidad, proyecto u otros temas.
- Incluir estados vacíos con un ejemplo que pueda descartarse.

## Guardado
Integra los datos en el sistema de progreso actual. No borres ni renombres los campos existentes. Diseña una versión de esquema y una migración segura desde los datos actuales. Mantén exportación/importación JSON y valida el contenido importado.

## UX y aprendizaje
La pantalla debe responder “¿Qué voy a estudiar hoy?” en pocos segundos. No muestres un calendario enorme por defecto: empieza con hoy, próximas tareas y resumen de la semana. Evita rachas punitivas. Una semana sin actividad no debe borrar logros.

Entrega el modelo de datos, la interfaz y las pruebas. Si crees que hace falta IndexedDB, justifica primero la decisión: para datos pequeños `localStorage` puede bastar; IndexedDB está pensado para estructuras mayores y acceso asíncrono. No migres por moda.
