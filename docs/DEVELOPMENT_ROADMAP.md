# RoadCode · Fases restantes

El punto de partida tras 05C.2A y sus pruebas están en el [estado del desarrollo](PROJECT_HANDOFF.md). Cada fila describe una propuesta que requiere delimitar y aprobar su siguiente entrega.

| Orden | Alcance propuesto | Dependencia | Evidencia de cierre |
| --- | --- | --- | --- |
| 1 · Ciudad, unidad 4 | Pasar de funciones a clases, instancias, estado válido y composición. Separar persistencia y probar métodos del proyecto histórico. | Colecciones y Cañón | Una persona puede modelar dos objetos, proteger una regla de estado y mostrar una prueba que detecte su incumplimiento. |
| 2 · Cima, unidad 7 | Convertir requisitos en criterios de aceptación, organizar el proyecto por responsabilidades y comprobar un flujo completo. | Ciudad y pruebas del Cañón. SQL y HTTP cuando el proyecto elegido los requiera. | Proyecto reproducible con entradas válidas, errores previstos, pruebas y explicación de decisiones. |
| 3 · Profundización por lenguaje | Priorizar ampliaciones concretas de JavaScript y SQL. Delimitar contenidos y ejecución antes de crear lecciones de Go o Rust. | Objetivos de aprendizaje, corpus autorizado y runtime viable por lenguaje. | Un incremento aprobado por lenguaje con citas, casos reales y seguimiento compatible. |

## Trabajo transversal sujeto a decisión

- **Biblioteca y publicación.** Resolver la disponibilidad del índice privado de la aplicación y decidir el tratamiento de los metadatos de colección ya públicos. Comprobar las citas y la búsqueda desde la aplicación después de cualquier intervención.
- **Evaluación y accesibilidad.** Validar la lectura del Reviewer con tecnología de asistencia. Una evaluación independiente de Python o JavaScript en servidor necesitaría diseño de aislamiento y aprobación previa.
- **Servicios opcionales.** Neon, correo y proveedores de IA remotos son decisiones independientes. Definir privacidad, costes y criterios de prueba antes de aprobar una integración.

Al cerrar cada fase, registrar los resultados en el [handoff](PROJECT_HANDOFF.md) y la evolución en el [changelog](../CHANGELOG.md). Las unidades conservan identificadores y esquema v4 salvo migración aprobada.
