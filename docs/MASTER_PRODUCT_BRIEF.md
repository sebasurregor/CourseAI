# RoadCode · Criterios de producto

RoadCode acompaña a una persona principiante o intermedia, especialmente en Ingeniería de Sistemas, hasta que pueda razonar sobre un problema, escribir un programa, comprobarlo y explicar sus decisiones. La interfaz habla español. El aprendizaje parte de fundamentos transferibles y usa lenguajes y herramientas cuando permiten demostrar una habilidad concreta.

## Experiencia de aprendizaje

- **Inicio** devuelve al estudiante a una acción concreta y permite retomar su trabajo.
- **Diagnóstico y Perfil** distinguen preferencias, autopercepción y respuestas evaluadas. Un error orienta el repaso y conserva el historial.
- **Aprender** conecta prerrequisitos, teoría, visualización, ejemplo, lectura, comprensión, predicción, taller y resumen mediante el motor de ocho pasos. Cada unidad aporta un proyecto observable.
- **Laboratorio** plantea un contrato con entradas, salidas y casos límite. Las pistas avanzan de la pregunta orientadora al detalle técnico. La solución se consulta bajo demanda.
- **Tutor y Reviewer** usan el contexto de la actividad y explican el origen de las evidencias. La IA orienta la siguiente decisión. Los resultados del navegador, las pruebas verificadas en el servidor y las declaraciones del estudiante tienen significados distintos.
- **Biblioteca** ofrece lecturas opcionales con edición, ubicación y propósito. Las explicaciones y los ejercicios se redactan para la academia. Los libros y el índice de texto completo permanecen en el equipo del propietario.

## Contratos de diseño e ingeniería

Summit identifica la academia y Soft Light define su interfaz. Los mapas deben funcionar con teclado, pantalla pequeña y movimiento reducido. La siguiente acción debe seguir visible. Las reglas y los tokens se mantienen en las [guías de diseño](design/UI_UX_RULES.md) y el [sistema visual](design/DESIGN_SYSTEM.md).

La experiencia principal usa HTML, CSS y JavaScript separados. El servidor local opcional reúne servicios de cuenta, sincronización, SQL, biblioteca e IA. Python del estudiante se ejecuta en el navegador aislado. Una cuenta permite decidir cómo sincronizar ante un conflicto. La clave histórica de almacenamiento, los identificadores y el contrato v4 requieren compatibilidad con el avance anterior. Las entradas importadas se validan antes de aplicarlas.

Las mejoras se entregan por unidad verificable. Cambiar almacenamiento, arquitectura, dependencias, costes o servicios externos requiere aprobación. La autoridad final sobre alcance, Git y publicación pertenece al usuario. El contexto inicial y los acuerdos de trabajo se conservan en [PROJECT_CONTEXT.md](../PROJECT_CONTEXT.md) y [AGENTS.md](../AGENTS.md). El diagnóstico y la persistencia tienen [especificaciones aprobadas](specifications/).

El [handoff](PROJECT_HANDOFF.md) es la fuente del estado actual. La secuencia propuesta de trabajo figura en el [roadmap](DEVELOPMENT_ROADMAP.md).
