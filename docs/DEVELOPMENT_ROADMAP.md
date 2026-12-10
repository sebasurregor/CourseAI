# RoadCode · Fases restantes

El punto de partida tras Cima y el proyecto integrador de Python (05C.2C) y sus pruebas están en el [estado del desarrollo](PROJECT_HANDOFF.md). Cada fila describe una propuesta que requiere delimitar y aprobar su siguiente entrega.

| Orden | Alcance propuesto | Dependencia | Evidencia de cierre |
| --- | --- | --- | --- |
| 1 · Ampliación de JavaScript | Partir de las cuatro lecciones de Costa y trasladar los contratos de tareas a funciones, objetos y arrays. Después, especificar interacciones DOM y eventos. | Variables, decisiones, bucles y funciones en JavaScript. Criterios de aceptación y separación de responsabilidades practicados en Cima. | Una función comprobada con casos y una interacción accesible cuyo comportamiento pueda reproducirse. |
| 2 · Profundización por lenguaje | Priorizar ampliaciones concretas de JavaScript y SQL. Delimitar contenidos y ejecución antes de crear lecciones de Go o Rust. | Objetivos de aprendizaje, corpus autorizado y runtime viable por lenguaje. | Un incremento aprobado por lenguaje con citas, casos reales y seguimiento compatible. |

## Preparación para JavaScript

Reutilizar los ocho pasos, el editor, el catálogo de casos y el patrón de evidencias del borrador. El Worker actual ejecuta lógica con entrada y salida de texto. Carece del DOM de la página y tiene la red bloqueada. Los ejercicios de transformación de datos caben en el runtime actual. Antes de preparar prácticas de DOM, eventos, promesas y peticiones HTTP, definir qué se comprobará y cómo aislarlo de la aplicación. Para APIs con almacenamiento, delimitar por separado HTTP, validación de peticiones, autorización, SQL parametrizado y despliegue.

## Trabajo transversal sujeto a decisión

- **Biblioteca y publicación.** La retirada local del inventario requiere aprobación de commit y publicación para alcanzar el remoto. Las versiones históricas conservan los metadatos.
- **Evaluación y accesibilidad.** Validar la lectura del Reviewer con tecnología de asistencia. Una evaluación independiente de Python o JavaScript en servidor necesitaría diseño de aislamiento y aprobación previa.
- **Servicios opcionales.** Neon, correo y proveedores de IA remotos son decisiones independientes. Definir privacidad, costes y criterios de prueba antes de aprobar una integración.

Al cerrar cada fase, registrar los resultados en el [handoff](PROJECT_HANDOFF.md) y la evolución en el [changelog](../CHANGELOG.md). Las unidades conservan identificadores y esquema v4 salvo migración aprobada.
