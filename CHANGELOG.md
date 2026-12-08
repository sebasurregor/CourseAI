# Changelog

## Perfil · Bienvenida guiada

- El asistente del perfil académico adopta el formato de bienvenida: barra de progreso con paso actual, botón para volver, «Continuar más tarde», la mascota de la cima formulando cada pregunta en un globo de diálogo y opciones en tarjetas amplias. Se conservan los pasos, las validaciones y el guardado v3.

## Experiencia guiada · Diagnóstico adaptativo, taller tipo editor y cuenta

- Movimiento con tres niveles en Perfil (Automático, Siempre, Desactivadas). Si el sistema pide reducir el movimiento, Automático mantiene fundidos suaves y «Siempre» activa todas las animaciones.
- Todas las vistas comparten objetivo, botón «← Volver a…» y código sobre fondo oscuro. Aprender abre un menú de lenguajes con logotipos; Inicio muestra el progreso por lenguaje, insignias recientes y «Continuar lección» solo con actividad previa.
- Diagnóstico adaptativo de 40 preguntas originales (10 competencias × 4 niveles) con «No estoy seguro», autopercepción integrada antes de cada tema, retroalimentación en rojo y verde con explicación, margen orientativo y punto de partida. Exige el perfil completado y conserva las respuestas históricas y el esquema v3.
- Taller con editor resaltado, números de línea, terminal bajo el editor, entrada del programa plegable, ayuda breve y pistas con bombilla amarilla que se desbloquean en orden.
- Doce insignias calculadas a partir de evidencias reales, sin penalizaciones.
- Perfil incorpora formularios accesibles para crear cuenta (usuario, correo, fecha de nacimiento con 18 años o más y contraseña de 12 a 128 caracteres), iniciar sesión y recuperar contraseña. No crean cuentas ni guardan datos hasta aprobar el servidor y la autenticación administrada.
- `tools/landscapes.py` regenera Valle, Ríos y puentes, Cañón y Costa con capas, perspectiva atmosférica y vegetación agrupada.

## Inicio, Laboratorio y acceso al diagnóstico

- Inicio distingue una recomendación de una lección con actividad previa y presenta el progreso junto al logotipo de cada lenguaje. El banner recorre 50 ambientes locales.
- El mapa incorpora un selector plegable con Python visible. Las vistas permiten volver al apartado anterior. El taller reúne objetivo, editor y consola con el código sobre fondo oscuro.
- Diagnóstico abre con una invitación. El asistente de perfil conduce de vuelta a esa invitación al finalizar. Se conservan las respuestas históricas y la persistencia v3.

## Learning Worlds · Ajustes visuales

- Perfil en la navegación, resumen académico y preferencia visual local separada del respaldo del estudiante.
- Rotación automática de Inicio, trayectorias continuas medidas en los nodos y paisajes revisados para Bosque y Ciudad.
- Go y Rust incorporan mapas de recursos propios, con identificación visual de JavaScript y SQL. Estado y comandos en [la transferencia del proyecto](docs/PROJECT_HANDOFF.md).


## Product Evolution 04

- Ocho mundos Soft Light con estaciones navegables, paisajes originales y control de movimiento. Taller en tres pasos, evaluación real de Python y diagnóstico de errores del intérprete.
- Inventario local de 04B y propuesta de consulta selectiva en [Knowledge Library](docs/catalogs/KNOWLEDGE_LIBRARY.md).
- Pendientes: **04C** diagnóstico adaptativo (banco de unas 122 preguntas, sesiones de 25–50, incertidumbre, evidencias y rúbricas de código y archivos de 1 a 100). **04D** cuentas, autenticación administrada, recuperación, perfil y sincronización con PostgreSQL en Neon conservando modo local e historial. Referencias de acceso en Figma, nodos 6:1929 y 6:67, por verificar. **04E** revisión complementaria local o mediante un proveedor apto para la edad, privacidad y presupuesto previstos. Se excluye el envío de trabajos personales o libros comerciales.


## Soft Light y Learning Experience 03

- Mapa de ocho unidades, cuatro lecciones Python, evaluaciones por pregunta y proyectos con entrega declarada.
- Consola Python 0.27.7 para los doce ejercicios originales, con entrada, salida, pruebas por caso, detención y límites. La práctica de LeetCode conserva el registro manual.
- Superficies claras, identidad Summit azul y métricas basadas en evidencias. Los respaldos mantienen el esquema v3.


## Learning Expansion 01 — Summit

- Persistencia v3 aditiva con recuperación de posición, evidencias, borradores por lenguaje, casos manuales y estados de práctica. Se mantiene la misma clave, la exportación y la protección frente a conflictos entre pestañas.
- El Laboratorio y las lecciones integran el catálogo del propietario con 50 actividades, 47 orígenes, filtros y paginación.
- Summit identifica la navegación y la pestaña con dos SVG locales originales.

## Product Redesign 02 — Plataforma de aprendizaje

- Aprender integra el plan semanal y las fases históricas e incorpora tres lecciones de Python con evidencias de comprensión y práctica.
- Laboratorio incorpora doce problemas con editor y comparación manual de salidas; Diagnóstico presenta una pregunta cada vez y Biblioteca reúne el catálogo original con filtros.
- Los nuevos resultados y borradores son de sesión. Se conserva el formato de almacenamiento v2.

## Design Refresh 01 — Graphite & Lavender

- Inicio prioriza la siguiente actividad y conserva la sesión guiada, el recorrido completo y la guía en secciones desplegables.
- La navegación se adapta al móvil y agrupa los respaldos. El perfil muestra un paso a la vez con selección, progreso y acciones accesibles.
- Se documentaron el [sistema visual](docs/design/DESIGN_SYSTEM.md) y las [20 reglas de interfaz y movimiento](docs/design/UI_UX_RULES.md).

## Iteración 3.1.2 — Perfil académico interactivo

- Inicio incorpora un asistente opcional de cuatro pasos con revisión editable. Se puede omitir, pausar, retomar y consultar con teclado.
- Las respuestas se guardan en `profile` mediante la persistencia v2 existente. El perfil se actualiza al importar o reiniciar el avance y avisa cuando los cambios solo están en memoria.
- Se añadieron pruebas del flujo, los límites de selección y la conservación del progreso educativo y la evaluación de competencias.

## Iteración 3.1.1 — Persistencia segura

- Se añadió el esquema v2 bajo la clave existente, con migración aditiva de los cinco campos v1 y valores iniciales vacíos para perfil y evaluación.
- La aplicación protege el contenido ilegible o incompatible, avisa cuando los cambios solo existen en memoria y permite exportarlos. Las importaciones modifican el avance después de validar y guardar el respaldo.
- Se validan las puntuaciones antes de importarlas y se muestran mediante texto del DOM. El mapa de inicio resalta únicamente la primera fase incompleta.
- Se incorporaron pruebas con almacenamiento simulado para migración, validación, recuperación, importación, exportación y reinicio.
- Tras la auditoría, importar y reiniciar requieren revisar los cambios de otras pestañas y confirmar el reemplazo de progreso existente. Si la copia vuelve a cambiar durante la confirmación, se cancela la operación.
- El primer fallo de guardado muestra un aviso visible además del mensaje persistente. Un fallo al generar o descargar un respaldo conserva el avance de la sesión.
- Se comprueban los pares históricos de puntuación y aprobación, el nivel de los perfiles completados y los 136 identificadores de los catálogos reales. Se publicaron las constantes de solo lectura y se añadió compatibilidad con un BOM UTF-8 inicial al importar.

## 1.0.0 — Entrega inicial del código fuente

- Se organizó la aplicación en HTML, CSS y JavaScript independientes.
- Se mantuvo el roadmap, diagnóstico, quizzes, plan semanal, ejercicios, recursos y seguimiento.
- Se incluyó una copia autónoma del HTML original en `backup/`.
- Se agregó documentación técnica y un prompt de contexto para continuar el desarrollo con Gemini.

## Migración a Google Antigravity
- Añadidas skills de workspace en `.agents/skills/`, ruta actual de Antigravity.
- Conservadas las skills antiguas en `.gemini/skills/` como respaldo.
- Actualizada la guía de Windows para la extensión oficial de VS Code y Antigravity CLI (`agy`).
- Añadida `MIGRACION_ANTIGRAVITY.md`.

## Sincronización documental (Google Antigravity)
- Actualizado `README.md` con la estructura real (`Mi_Roadmap_Gemini_Ready/`), la carpeta `docs/`, la diferenciación entre `.agents/skills/` (skills principales) y `.gemini/skills/` (copias legacy), y ejemplos de ejecución local actualizados para VS Code + Live Server y Python en Windows/PowerShell.
- Actualizado `docs/README_KIT_IA.md` para reflejar el kit integrado en `docs/` (`docs/prompts/` y `docs/SKILLS_Y_RECURSOS.md`), el uso con Google Antigravity y la ubicación real de las skills principales y legacy.
- Actualizado `docs/SKILLS_Y_RECURSOS.md` para priorizar Google Antigravity (`GEMINI.md` y `.agents/skills/`), aclarar el estado legacy de `.gemini/skills/` y Gemini CLI para cuentas personales, y añadir enlaces oficiales de documentación de Antigravity.
