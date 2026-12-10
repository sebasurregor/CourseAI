# RoadCode · Macrofase 01

Base publicada `74f5da5` en main. El [handoff](PROJECT_HANDOFF.md) reúne las comprobaciones de esta entrega.

| Bloque | Entrega |
| --- | --- |
| A · JavaScript | Costa amplía la ruta con 20 lecciones. El proyecto ejecuta lógica de tareas y ofrece un formulario declarativo para observar eventos y accesibilidad. |
| B · SQL | Archipiélago añade 14 lecciones y un informe de préstamos sobre datos sintéticos. El ejecutor efímero aplica su política tanto al preparar las tablas como al consultar. |
| C · Go | Estuario incorpora 14 lecciones y un proyecto de lecturas JSON. Los programas y casos requieren Go local. |
| D · Rust | Taller de la ribera incorpora 15 lecciones y un auditor de lecturas. Los programas y casos requieren Rust local. |
| E · Adaptive Learning | Inicio conserva la reanudación y propone una ruta y repasos según el perfil y el banco de 120 preguntas. |
| F · Integración | Summit Motion comparte efectos y preferencias. Las cinco rutas reutilizan el motor, catálogos, Tutor, Reviewer y evidencias de v4. |

## Decisiones pendientes

- **DOM y red en prácticas de JavaScript.** Las actividades actuales usan transformaciones con datos, simulaciones y una demostración de interfaz propia. Para evaluar código web del alumno se propone un iframe de origen opaco con DOM desechable y CSP sin red. Las peticiones educativas podrían usar una respuesta sintética, con límites de ejecución y salida. Requiere un diseño y autorización separados.
- **SQL como prioridad del perfil.** v4 valida `profile.languages` y `priorityLanguages` con un conjunto cerrado. Propuesta para una versión posterior: admitir SQL, preservar el orden, mantener la compatibilidad con respaldos v1–v4 y probar importación, exportación y sincronización. SQL ya es visible desde Inicio, el mapa y Laboratorio.
- **Ejecución integrada de Go y Rust.** Evaluar toolchains aislados, recursos y compatibilidad antes de aprobar dependencias. Las salidas que compara el usuario quedan como práctica local declarada.
- **Continuidad web.** Profundizar en DOM, peticiones, API, validación de servidor y SQL parametrizado con un entorno aprobado. La verificación externa de tecnología de asistencia y el rendimiento en dispositivos variados también quedan pendientes.
