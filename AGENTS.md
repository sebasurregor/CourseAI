# Mi Roadmap de Programación — Instrucciones para Codex

## Propósito y contexto

Continúa la plataforma educativa existente. Su propósito es desarrollar autonomía en programación, desde los fundamentos hasta las competencias universitarias y profesionales, mediante una experiencia interactiva y personalizada.

Lee y respeta `GEMINI.md`, `PROJECT_CONTEXT.md`, `GEMINI_PROMPT.md`, `README.md`, `CHANGELOG.md` y las especificaciones aprobadas por el usuario. Los ejemplos y prompts de tareas futuras solo se ejecutan cuando el usuario autoriza su alcance.

## Colaboración y Git

- Codex actúa inicialmente como desarrollador principal y Google Antigravity como auditor independiente. ChatGPT apoya la arquitectura, la planificación y la revisión técnica. El usuario conserva la autoridad final.
- Las auditorías independientes son de solo lectura salvo autorización expresa. Comprueba el alcance aprobado antes de incorporar cambios de otro agente.
- Antes de editar, revisa `git status`, `git diff` y las diferencias preparadas con `git diff --cached`. Preserva los cambios del usuario. Si otro agente está editando el mismo archivo o aparecen cambios inesperados en él, coordina la edición antes de continuar.
- Requiere autorización del usuario para hacer commits, merges, publicaciones o cambios de rama. Conserva un historial comprensible y evita operaciones destructivas al resolver conflictos.

## Desarrollo incremental

- Aborda una mejora verificable por iteración. Localiza primero el comportamiento en `index.html`, `assets/css/styles.css` y `assets/js/app.js`. Presenta objetivo, plan, archivos afectados, riesgos y dependencias. Obtén aprobación antes de cambiar arquitectura, almacenamiento, backend, costes, servicios externos o dependencias.
- Conserva las funcionalidades existentes salvo autorización expresa. Mantén HTML, CSS y JavaScript separados. Prioriza simplicidad, legibilidad y mantenibilidad. Evita complejidad, dependencias y duplicación innecesarias de reglas de negocio o datos derivados.
- Usa identificadores estables. Si el progreso guardado depende del orden de los elementos, cualquier reordenación requiere una migración aprobada.

## Seguridad y persistencia

- Respeta el contrato de persistencia de `GEMINI.md`. Nunca elimines ni sobrescribas silenciosamente datos válidos. Prueba cada migración y el ciclo de exportación e importación con datos sintéticos y almacenamiento aislado.
- Trata los archivos importados como contenido no confiable. Valida la estructura, los tipos y los valores de todos los datos antes de aplicarlos. Muestra el texto del usuario con operaciones seguras como `textContent`.
- No uses `eval` ni `new Function`. Protege las credenciales y solicita autorización antes de realizar llamadas externas con datos del estudiante.

## Experiencia educativa y skills

Al diseñar o revisar interfaces, aplica las [reglas de interfaz y movimiento](docs/design/UI_UX_RULES.md) y utiliza los [tokens y patrones visuales](docs/design/DESIGN_SYSTEM.md).

- Mantén la interfaz en español, moderna, accesible y adaptable a móvil y escritorio. Presenta la información en pasos breves y progresivos para evitar la saturación visual y los bloques extensos de texto.
- Distingue la autopercepción, la comprensión demostrada y la práctica autónoma. Favorece la resolución independiente con pistas graduales. Evita la gamificación punitiva.
- Utiliza las skills pertinentes de `.agents/skills/`: `roadmap-maintainer` para mantenimiento, `learning-experience-designer` para diseño pedagógico y `frontend-quality-review` para revisión de interfaz y regresiones. Conserva las copias de compatibilidad de `.gemini/skills/`.

## Definición de terminado

1. Comprueba que la implementación cumple el alcance autorizado.
2. Ejecuta pruebas proporcionales al cambio y verifica las regresiones relevantes.
3. Registra la mejora en `CHANGELOG.md` y actualiza las guías afectadas cuando corresponda.
4. Informa qué cambió, qué pruebas ejecutaste, sus resultados, los riesgos, las limitaciones y las comprobaciones pendientes. Nunca inventes resultados.
5. Obtén la aprobación del usuario antes de hacer un commit.
