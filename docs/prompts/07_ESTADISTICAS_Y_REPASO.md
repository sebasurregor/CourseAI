# 07 — Estadísticas útiles y repaso espaciado

Crea una sección **Mi progreso** que convierta los datos reales de la aplicación en información fácil de entender.

## Indicadores
- Fases y temas completados respecto del total existente.
- Ejercicios iniciados, terminados y pendientes.
- Quizzes intentados y puntuaciones guardadas.
- Sesiones y minutos de estudio registrados manualmente.
- Distribución de actividad por tema o lenguaje.
- Proyectos en curso y finalizados.

Cada gráfico debe explicar qué mide y de qué datos sale. Si no hay datos suficientes, muestra un estado vacío y no inventes resultados. Evita confundir “marcado como completado” con “dominio demostrado”.

## Repaso espaciado sencillo
- Permite marcar un concepto como “fácil”, “con dudas” o “difícil”.
- Programa una próxima revisión sugerida y permite cambiarla.
- Da prioridad a errores y conceptos que el usuario marcó como difíciles.
- Muestra una cola diaria pequeña: máximo 3–5 elementos por defecto, configurable.
- El usuario puede posponer o completar una revisión.
- Explica que es una ayuda de organización, no una medición científica exacta de memoria.

Puedes evaluar Chart.js para gráficos sencillos. No añadas una dependencia si los indicadores se pueden mostrar mejor con HTML/CSS. Si instalas librerías, documenta cómo se agregan y cómo se mantienen.

Mantén la migración de datos y la exportación/importación. Prueba con almacenamiento vacío, datos reales, datos antiguos y JSON importado inválido.
