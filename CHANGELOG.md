# Changelog
## Macrofase 01 · Academia multilenguaje, personalización y Summit Motion

- Costa, Archipiélago, Estuario y Taller de la ribera suman 63 lecciones y 126 talleres. Cada ruta incorpora un proyecto y usa el motor de ocho pasos.
- Inicio conecta el perfil con el diagnóstico para proponer un siguiente tema y repasos. El Tutor y el Reviewer reciben el contexto de cada taller y distinguen ejecución de práctica local.
- La preparación de los datos de SQL aplica las mismas restricciones que la consulta. Se verificaron ocho citas bibliográficas nuevas con el índice privado.
- Summit Motion comparte tokens, transiciones breves, foco, movimiento reducido y feedback de progreso. Las comprobaciones y decisiones pendientes figuran en el [handoff](docs/PROJECT_HANDOFF.md).

## 05C.2C · Cima y proyecto integrador

- Seis lecciones reúnen los fundamentos de Python en un gestor de tareas. Doce talleres preparan los seis hitos y un decimotercer taller prueba el programa integrado contra ocho sesiones independientes.
- El proyecto atribuye la evidencia al borrador que se ejecutó. El estudiante puede comprobar el archivo JSON virtual, reproducir la consola y volver al hito desde el editor.
- Se verificaron doce citas nuevas con el índice privado. El inventario bibliográfico se retiró del seguimiento local tras validar la copia privada y la búsqueda. El historial conserva los metadatos.
- El [handoff](docs/PROJECT_HANDOFF.md) recoge el alcance curricular y las pruebas. El [roadmap](docs/DEVELOPMENT_ROADMAP.md) delimita la futura ampliación de JavaScript.

## 05C.2B · Ciudad y biblioteca privada

- Seis lecciones y doce talleres de objetos, composición, reglas puras y pruebas. El proyecto de biblioteca enlaza seis hitos con las evidencias del borrador actual.
- La búsqueda y el Tutor utilizan el índice privado recuperado. El indexador admite metadatos locales opcionales sin depender del inventario versionado. El [handoff](docs/PROJECT_HANDOFF.md) documenta la retirada pendiente y las verificaciones.

## 05C.2A · Cañón y consolidación

- Cinco lecciones enlazan módulos, archivos, JSON y CSV, depuración y pruebas con diez talleres y 37 casos. Los ejercicios de archivos usan el entorno virtual de Pyodide.
- Se verificaron diez citas nuevas y se probaron el Tutor y el Reviewer con Ollama local y datos sintéticos.
- El [handoff](docs/PROJECT_HANDOFF.md) registra la referencia publicada, las pruebas y la revisión focalizada del historial. El [brief](docs/MASTER_PRODUCT_BRIEF.md) y el [roadmap](docs/DEVELOPMENT_ROADMAP.md) reúnen los criterios de producto y las fases posteriores.

## 05C.1 · Academia de Python

- Valle incorpora Terminal y rutas y Git e historial. Ríos incorpora Cadenas, Tuplas, Diccionarios, Conjuntos, Pilas y colas, Búsqueda y Ordenamiento. Las nueve lecciones usan el lector de ocho pasos y añaden 27 preguntas, con tres trazas de ejecución y seis visualizaciones comparables.
- Laboratorio añade 18 talleres de Python con 68 casos, un ejercicio guiado y un reto evaluable por tema. Veinte actividades de LeetCode se enlazan a los temas nuevos conservando su identificación y su avance.
- Inicio retoma la actividad más reciente de una lección incompleta. El mapa muestra el progreso de cada unidad, el diagnóstico enlaza preguntas de repaso con nuevas lecciones y el Reviewer usa el orden curricular al recomendar la siguiente actividad.
- Se verificaron 61 citas con el índice privado. Se cerraron las 18 pendientes y se añadieron 18 referencias, incluidas secciones de los cuadernos de Carlos Alberto Álvarez Henao.
- Python cuenta con 17 lecciones, 46 talleres y 155 casos. Las unidades 3, 4 y 7 siguen en exploración guiada. El [handoff](docs/PROJECT_HANDOFF.md) recoge sus dependencias y el patrón curricular reutilizable.

## 05B · Inteligencia del Reviewer e integración del aprendizaje

- **Recorrido comprobado en Chrome:** Lección → Taller → Editor → Ejecución → Casos → Reviewer → Calificación → Retroalimentación → Siguiente actividad, con soluciones correctas, parciales e incorrectas, además de:
  - cancelación;
  - Ollama no disponible (se ve el mensaje y «Reintentar»; el análisis estático sigue visible);
  - errores de sintaxis;
  - ciclos infinitos y límite de salida;
  - recarga de la página: el borrador se conserva.

  El historial por cuenta lo cubren las pruebas del servidor.
- **Defectos corregidos:**
  - El filtro «Tema» del Laboratorio repetía «Funciones»: los temas de JavaScript y SQL llevan ahora su lenguaje.
  - Un ciclo que imprime sin parar llenaba la terminal con más de 8 000 líneas y el estado solo decía «Error de ejecución.». Ahora la terminal muestra las primeras y las últimas líneas («… N líneas omitidas …») y el estado da el motivo (límite de salida, tiempo agotado o la excepción). La comparación de salidas no cambia.
  - Las recomendaciones de la revisión eran texto sin navegación.
  - La IA afirmaba que faltaba un `return` que existía o que una solución correcta «no devuelve el valor esperado». Esas frases se retiran.
- **Análisis estático de Python** (`server/analysis/`):
  - Usa solo `ast` y `compile()`, en un subproceso `python -I` con el código por la entrada estándar, entorno mínimo, 4 s y salida acotada. Nunca ejecuta el código: lo comprueba una prueba que intenta imprimir, escribir un archivo, lanzar un proceso y entrar en un ciclo infinito.
  - Detecta:
    - sintaxis, con línea y explicación en español;
    - nombres no definidos;
    - variables, parámetros e importaciones sin uso;
    - convenciones de nombres de PEP 8;
    - complejidad ciclomática por función y anidamiento;
    - ciclos `while` que no cambian su condición;
    - funciones sin `return` cuyo resultado se usa;
    - código inalcanzable, `except` genérico, comparaciones con `None`, líneas largas y sangría.
  - 8 talleres declaran en `problems.js` restricciones comprobables (`usa`, `prohibe`, `metodos`, `funciones`).
  - Las 28 soluciones de referencia no dan errores ni incumplimientos.
  - Ruff no estaba instalado y no se instaló. Su integración es opcional: solo funciona si `RUFF_PATH` apunta a un Ruff ya instalado.
- **Reviewer híbrido** (misma rúbrica `rubrica-3`, prompt `prompt-6`):
  - Las pruebas siguen decidiendo la corrección.
  - La herramienta aporta evidencia para requisitos, legibilidad y buenas prácticas (`fuente: estatico`), y la IA aporta la interpretación y la eficiencia.
  - Un «cumple» de la herramienta dice qué comprobó. Sin nombres propios, la legibilidad no se califica.
  - Las convenciones de estilo se marcan como tales y nunca cuentan como error funcional.
  - El modelo recibe los hechos comprobados y se retiran sus afirmaciones que los contradicen.
  - El análisis lo calcula el servidor y se muestra aparte de las pruebas del navegador, que siguen siendo formativas.
- **Medición antes y después** (`npm run ai:review-eval`): `qwen2.5-coder:7b` local, 12 programas con 2 repeticiones por variante, 48 revisiones, el mismo servidor con y sin analizador.
  - Cobertura de la rúbrica: 50,0 % → 67,5 %. En los cuatro criterios cualitativos: 37,5 % → 59,4 %.
  - Afirmaciones falsas publicadas (un `return` que existe, «no devuelve» con los casos superados): 5 → 0.
  - Acuerdo con las 20 etiquetas de referencia: 5 de 20 (15 quedaban sin evaluar) → 20 de 20. Las etiquetas cubren lo que la herramienta comprueba (restricciones, nombres, variables sin uso), así que no miden la precisión general de la IA.
  - Tiempo medio: 9,9 s → 10,1 s.
  - Eficiencia sigue casi siempre sin evaluar: no hay evidencia suficiente y no se inventa.
  - Una primera medición daba «cumple» en buenas prácticas a funciones que imprimen en vez de devolver. Ahora la herramienta no lo concede si hay un error posible o una restricción incumplida, y la medición se repitió.
- **Experiencia del estudiante tras la revisión:**
  - puntuación sobre los criterios evaluados y cobertura de la rúbrica;
  - casos superados;
  - análisis estático plegable (se abre solo si hay errores), con posibles errores, restricciones y convenciones;
  - rúbrica plegable con la fuente de cada criterio;
  - actividad recomendada con botón: repasar la lección, ir al siguiente taller o ejecutar los casos;
  - referencias con huella verificada;
  - «Volver al editor» y «Revisar de nuevo».

  No se revela ninguna solución.
- **Pruebas:**
  - `tests/static-analysis.test.mjs`: 15 pruebas nuevas.
  - `tests/academy_browser.py` (Playwright) cubre los límites de tiempo y de salida en el motor y en el Laboratorio.
  - `npm run ai:review-eval` compara el revisor con y sin análisis estático.
  - `docs/PROJECT_HANDOFF.md` detalla el estado real del contenido.

## 05A · Biblioteca de conocimiento y Academia de Python

- **Cursos de Carlos Alberto Álvarez Henao indexados.** Se indexaron 60 cuadernos de cuatro cursos abiertos de EAFIT, leídos en modo de solo lectura desde sus ZIP.
  - Los cuadernos se dividen por secciones (encabezados) y se citan como «sección N del cuaderno».
  - Cada documento guarda su licencia:
    - 42 cuadernos declaran «Texto CC BY · código MIT»;
    - 16 cuadernos de 2018 son MIT;
    - 2 no declaran licencia y quedan solo como referencia.
  - El índice migra solo para admitir `IPYNB` y `licencia`; la migración está probada con datos sintéticos.
  - El índice queda en 234 documentos, 233 con texto.
  - Nuevas opciones: `--courses`, `--force` y `LIBRARY_COURSES`.
- **Cuatro lecciones nuevas:** ciclo while, ciclo for, funciones y listas.
  - Las tres primeras se añaden al final del Bosque y listas abre los Ríos. No se reordena ni renombra ninguna lección anterior.
  - Cada lección incluye ejemplo, pregunta, predicción, reto y lecturas.
  - Cada una tiene una **visualización paso a paso**. Marca la línea que va a ejecutarse y la que acaba de ejecutarse, y muestra:
    - las variables;
    - los índices de las listas;
    - las llamadas en curso y el valor devuelto;
    - la salida.

    Los pasos coinciden con la ejecución real: `tools/python-trace.py` lo comprueba en las pruebas.
- **16 talleres originales** (Inicial, Intermedio y Avanzado), con restricciones, código inicial, casos, dos pistas y explicación. Incluyen una pila de «deshacer».
  - Las 87 pruebas de casos de los 28 talleres de Python pasan con CPython 3.12 y también con Pyodide en el Laboratorio, en Chrome.
  - Ningún código inicial resuelve su taller.
  - En el Laboratorio, la lista «Listas» muestra los cuatro talleres propios junto a las prácticas de LeetCode asignadas.
- **Ciclos que imprimen sin parar.** Antes mostraban `OSError: [Errno 29] I/O error`. Ahora el Laboratorio explica que se alcanzó el límite de salida (16 KB) y pide revisar que la condición llegue a ser falsa. Los demás errores se muestran igual que antes.
- **Referencias verificadas.** Cada cita indica título, autor, edición, sección, página impresa y página del PDF, o el número de sección del cuaderno. Incluye el identificador SHA-256 de la copia y la licencia de los cuadernos.
  - Se corrigieron páginas y ejercicios de las lecciones anteriores: *Learn Python the Hard Way* 5.ª ed., *Python Distilled* §2.3 y *Fluent Python*.
  - `npm run library:verify` comprueba las 25 citas contra el índice: 25 correctas.
- **Tutor y Reviewer.**
  - Las citas de cuadernos llegan con formato y licencia.
  - Las recomendaciones del Reviewer enlazan con la lección correspondiente.
  - 14 prácticas de LeetCode se reasignan a ciclos, funciones y listas, sin copiar sus enunciados.
- **Mapas.**
  - El Valle y los Ríos indican qué lecciones están «en preparación», y una unidad con lecciones pendientes nunca se marca como completada.
  - El diagnóstico envía «Ciclos», «Funciones» y «Estructuras de datos» a sus lecciones.
- **Siguiente bloque:** análisis estático para el Reviewer, descrito en [REVIEWER_ANALISIS_ESTATICO.md](docs/REVIEWER_ANALISIS_ESTATICO.md).

## Tutor IA · Revisor consolidado, integridad y proveedores

- **Pistas sin la respuesta.** *Dame una pista* sube por tres niveles:
  1. Orientación conceptual.
  2. Zona del problema.
  3. Sugerencia técnica.
  - Una guarda en el servidor retira la frase que dicte una condición, expresión, `return`, cláusula SQL o bloque de código que no esté en tu código. Conserva el resto de la orientación o, si no queda nada útil, señala la zona.
  - Tras la tercera pista, **Ver una solución completa** pide confirmación. El servidor rechaza la solución sin ella.
- **Rúbrica con evidencia.** Cada nivel muestra la línea, el fragmento de tu código y una explicación breve.
  - Las observaciones genéricas, repetidas, inventadas o que dictan la corrección quedan «No evaluable».
  - La eficiencia solo se evalúa si hay recorridos o consultas.
  - La corrección sigue saliendo de las pruebas.
- **Origen del resultado.**
  - Python y JavaScript muestran «comprobación en tu navegador»: es formativa, no una certificación.
  - SQL se vuelve a ejecutar en el ejecutor aislado del servidor: «verificado por el servidor».
  - El historial guarda el origen, pero no el código ni los fragmentos.
- **Benchmark con el formato real del Laboratorio:** 21 casos que incluyen saltos de línea, espacios, salidas múltiples, errores, casos límite y los tres niveles de pista. Calidad del 99 %, sin fugas de solución.
- **Ollama:**
  - `OLLAMA_NUM_PARALLEL=2`. Con cuatro consultas simultáneas no hubo errores ni desbordamiento de VRAM, y una consulta sola no se hizo más lenta.
  - Se eliminó `OLLAMA_ORIGINS=*`.
  - Medidas y reversión en [IA_RENDIMIENTO.md](docs/IA_RENDIMIENTO.md).
- **Proveedores remotos investigados, sin activar.** Groq es el candidato principal y Cloudflare Workers AI la alternativa: [IA_PROVEEDORES.md](docs/IA_PROVEEDORES.md).
- [PROJECT_HANDOFF.md](docs/PROJECT_HANDOFF.md) recoge el estado real de las nueve áreas del producto.

## Tutor IA · Rendimiento, revisor con rúbrica e historial

- **Respuestas que empiezan antes.** Con el modelo en memoria, la revisión muestra su primer texto en 0,7 s (antes, 2,7 s) y una pista completa llega en 0,7–1,2 s. La academia precarga el modelo al abrir el Tutor o un ejercicio y lo mantiene 30 minutos (`AI_KEEP_ALIVE`). Mediciones, experimentos y cómo revertir: [IA_RENDIMIENTO.md](docs/IA_RENDIMIENTO.md).
- **Revisor por partes.** Primero aparece el resultado de las pruebas. Después llegan el resumen, lo que va bien, lo que mejorar, el siguiente paso y una pregunta, cada uno cuando está completo. La **rúbrica** sale al final, solo tras validar la respuesta entera:
  - La corrección la deciden las pruebas.
  - Requisitos, legibilidad, eficiencia y buenas prácticas llevan evidencia con número de línea, o «No evaluable».
  - Se descartan frases que contradicen el resultado de las pruebas.
- **Para seguir aprendiendo:** la revisión sugiere la lección, ejercicios del mismo tema y páginas de tu biblioteca (solo título y página).
- **Historial de evaluaciones** por cuenta: nivel de cada criterio y resumen, sin guardar tu código.
- **Pistas graduales:** *Dame una pista* sube un nivel cada vez (orientar, recordar el concepto, pseudocódigo) sin dar la solución.
- **Perfiles automáticos** FAST, BALANCED y DEEP con el mismo modelo. **Caché** por persona, **cola** acotada con aviso de saturación, límite por cuenta y cancelación al repetir la consulta. Botones **Detener** y **Reintentar**.
- **Capa de proveedores** en `server/ai/`. Ollama es el proveedor local y queda opcional. No se activó ningún proveedor externo.
- Skill `local-llm-performance` y benchmark `npm run ai:bench` con 15 casos sintéticos.

## Cuentas, tutor con Ollama, biblioteca personal y rutas de JavaScript y SQL

- **Guardado v4.** Los ejercicios verificados, las lecturas y los cursos declarados ya no se pierden al recargar. Un avance v3 se migra en memoria sin escribir al leer. Exportar e importar se probaron con datos sintéticos y almacenamiento aislado, y se rechazan evidencias manipuladas.
- **Servidor local opcional** (`npm start`, Node.js 22.13 o posterior): cuentas con Better Auth sobre PostgreSQL (embebido en local, Neon preparado), verificación de correo, recuperación de contraseña y guardado en la nube con revisiones. Cada cuenta solo ve su avance y nunca se sobrescribe en silencio. Los correos locales van a `.local/outbox`. Neon y el correo real quedan pendientes de autorización.
- **Sección Cuenta** propia en la navegación, separada de Perfil. Pantalla dividida inspirada en las referencias de Figma (nodos 6:1929 y 6:67): crear cuenta, iniciar sesión con usuario o correo, confirmar correo, recuperar acceso y revisión antes de sincronizar («Conservar este navegador», «Conservar mi cuenta» o «Decidir más tarde»).
- **Diagnóstico ampliado a 120 preguntas** originales (12 por competencia, 4 de cada nivel). Al repetirlo salen otras preguntas y el orden de las opciones varía. Las respuestas históricas se conservan.
- **Tutor IA con Ollama**, desactivado por defecto: seis modos de ayuda para cuando no recuerdas algo de una lección, «Revisar con IA» en la evaluación del Laboratorio con pistas graduales sin dar la solución, aviso de que la IA puede equivocarse y conversaciones sin guardar. Solo responde a este equipo. Paso a paso en [CUENTAS_Y_OLLAMA.md](docs/CUENTAS_Y_OLLAMA.md).
- **Biblioteca personal.** `npm run library:index` crea un índice SQLite FTS5 privado fuera del repositorio con los 174 libros de la colección, leídos en modo de solo lectura. Las lecciones añaden «Profundiza con tus libros» con libro, capítulo, página y qué mirar, y la Biblioteca muestra «Tu colección». El tutor cita páginas sin reproducir capítulos.
- **Rutas de JavaScript y SQL** con cuatro lecciones interactivas cada una, como las de Python, y 32 ejercicios nuevos con casos de prueba. JavaScript se ejecuta en un Worker aislado (sin red ni `eval`) con errores explicados en español. SQL se ejecuta en el servidor con SQLite en memoria, sin ATTACH ni PRAGMA y con un límite de 3 segundos. SQL Cookbook se suma a la Biblioteca. Dos insignias nuevas: «Costa explorada» e «Islas conectadas».
- **Arranque seguro:** `npm start` reserva el puerto antes de abrir la base de datos. Si la academia ya está abierta en otra terminal, avisa en español y termina sin tocar la carpeta de datos que usa la otra instancia.
- **Alineación revisada** en 7 vistas a 4 anchuras: portadas con monograma, selector segmentado en rejilla y migas de pan que no se parten en móvil.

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
