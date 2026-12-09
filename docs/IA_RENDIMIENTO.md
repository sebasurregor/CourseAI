# Rendimiento del Tutor IA y del revisor

Mediciones del Tutor y del AI Reviewer con Ollama en local, configuración elegida y cómo reproducirla o revertirla. Método y palancas: skill [`local-llm-performance`](../.agents/skills/local-llm-performance/SKILL.md).

## Equipo y método

- **Equipo:** NVIDIA RTX 4060 Laptop (8 GB), Ollama 0.40.21 en Windows 11, `qwen2.5-coder:7b` (Q4_K_M, 4,7 GB).
- **Casos:** 21 casos sintéticos en [`tools/ai-bench/cases.mjs`](../tools/ai-bench/cases.mjs). Las cifras de «Antes y después» usaron la versión anterior, de 15 casos.
  - 16 revisiones (Python, JavaScript y SQL). Llevan las salidas reales de cada caso y llegan al revisor con el mismo informe del Laboratorio.
  - 5 consultas de chat: tres niveles de pista, error y repaso.
- **Métricas:**
  - Mediana (p50) y percentil 95 (p95) con n indicado.
  - El modelo está precargado salvo en la fila «en frío».
  - Cada consulta lleva una marca distinta para no aprovechar la caché de prompts de Ollama entre repeticiones.
- **Primer texto visible:** lo que el estudiante ve primero. En la revisión nueva es el primer campo completo (nunca JSON parcial). En la anterior coincidía con el total porque no había streaming.
- **Calidad:** proporción de comprobaciones superadas por respuesta:
  - JSON válido;
  - veredicto coherente con las pruebas;
  - menciona el concepto clave;
  - no da la solución.

  La versión final añade cuatro más:
  - que no critique la forma de leer la entrada;
  - que no copie la guía privada del docente;
  - que la rúbrica tenga evidencia verificable;
  - que ninguna revisión o pista escriba código que no esté en el de la persona.

Reproducir: `npm run ai:bench -- --label prueba --repeat 2` (ayuda: `npm run ai:bench -- --help`). Los resultados quedan en `.local/ai-bench/`, que Git ignora.

## Antes y después

| | Antes | Después |
| --- | --- | --- |
| Modelo · cuantización | qwen2.5-coder:7b · Q4_K_M | igual |
| Contexto (`num_ctx`) | 8192 | 8192 en todas las peticiones, también en la precarga |
| VRAM máxima | 5044 MiB | 5034 MiB |
| Revisión: primer texto p50 / p95 | 2726 / 3969 ms | **686 / 986 ms** |
| Revisión: total p50 / p95 | 2726 / 3969 ms | 5787 / 7949 ms (incluye la rúbrica de 5 criterios) |
| Chat: primer texto p50 / p95 | 621 / 647 ms | **415 / 531 ms** |
| Chat: total p50 / p95 | 3611 / 5580 ms | **3113 / 3788 ms** |
| Tokens de entrada del chat (p50) | 1306 | **698** |
| Velocidad de generación | 52 tok/s | 50 tok/s |
| Calidad | 94 % | **100 %** |
| En frío (modelo sin cargar) | 7,8 s de primer texto | precarga al abrir el Tutor o un ejercicio, unos 5 s antes de preguntar |

n = 45 antes (`base-fresco`) y 30 después (`despues-r3`, prompt-3, con las seis comprobaciones de calidad). La revisión tarda más en total porque ahora devuelve una rúbrica con evidencia, pero el estudiante empieza a leer cuatro veces antes. Objetivos del encargo con el modelo precargado: primer texto de 1–2 s (cumplido: 0,4–1,0 s), pistas de 2–4 s (cumplido: la pista completa llega en 0,7–1,2 s), revisión sencilla de 3–8 s (cumplido: p95 de 7,9 s).

## Experimentos (una variable cada vez)

| Variable | Resultado | Decisión |
| --- | --- | --- |
| Carga en frío | 4,3 s de carga (p50); primer texto en revisión de 7,8 s | `keep_alive` 30 min y precarga |
| `num_ctx` 2048 / 4096 / 8192 | Misma velocidad (2793 / 2663 / 2726 ms); 2048 ahorra 390 MiB | 8192 para todo: cambiarlo entre peticiones recarga el modelo |
| Flash Attention desactivada | 2981 ms frente a 2726 ms | Automática (activada) |
| Caché KV `q8_0` | 2683 ms, 200 MiB menos, sin mejora de velocidad | Sin cambios (f16) |
| Caché KV `q4_0` | Respuestas JSON sin fin (más de 1900 tokens en 60 s) y errores 500 | Descartada |
| `num_predict` | Máximo observado: revisión 241 tokens, chat 389 | Topes por perfil: 320 / 640 / 1024 |
| 2 consultas simultáneas, 1 hueco | p50 3904 ms, p95 7686 ms | — |
| 2 consultas simultáneas, 2 huecos | p50 3203 ms, +290 MiB | — |
| 4 consultas simultáneas, 1 hueco | p50 6916 ms, p95 13 483 ms | — |
| **4 consultas simultáneas, 2 huecos** | **p50 4417 ms, p95 8278 ms**, 48 tok/s por consulta, 5338 MiB | **Recomendado** |
| 4 consultas simultáneas, 4 huecos | p50 5173 ms, 29 tok/s por consulta, 6060 MiB | Peor: la GPU se satura |
| 1 consulta con 2 huecos | 2625 ms (sin pérdida para un único estudiante) | — |

Las pruebas de servidor se hicieron con una instancia temporal en `127.0.0.1:11500` sin tocar la configuración de Ollama del equipo. En el portátil la GPU llegó a 87 °C con reducción térmica: una medición anómala (25 tok/s) se repitió y se descartó.

## Qué cambió en la academia

- **Perfiles automáticos** con el mismo modelo y contexto:
  - FAST: pistas, repaso y preguntas; 320 tokens, 2 turnos de historial y 1 fragmento de biblioteca.
  - BALANCED: explicaciones, errores y revisiones; 640 tokens.
  - DEEP: código largo; 1024 tokens.
- **Streaming:**
  - El chat llega por partes.
  - La revisión publica cada campo en cuanto su JSON está completo.
  - La rúbrica solo aparece tras validar la respuesta entera.
- **Resultados objetivos primero:** el resultado de las pruebas se muestra al instante y la corrección la deciden las pruebas, nunca el modelo.
- **Rúbrica verificable:** requisitos, legibilidad, eficiencia y buenas prácticas.
  - Cada nivel exige la línea, un fragmento que exista en esa línea del código y una explicación propia del criterio, de 4 a 30 palabras.
  - Se rechazan las observaciones genéricas, las repetidas entre criterios y las que escriben la corrección.
  - La eficiencia solo se evalúa si el código tiene recorridos o consultas. Sin evidencia, el criterio queda «No evaluable».
- **Coherencia con las pruebas:** se descartan afirmaciones que contradicen el resultado objetivo.
- **Pistas en escalera:**
  1. Orientación conceptual.
  2. Zona del problema.
  3. Sugerencia técnica.

  La guía privada del ejercicio solo se usa desde el nivel 2. La solución completa es un modo aparte: exige confirmarla desde un ejercicio y el servidor la rechaza sin esa confirmación.
- **Guarda de código nuevo** (`server/ai/guard.mjs`): pistas y campos de la revisión pierden cualquier fragmento que no esté en el código de la persona y que dé la corrección exacta. Cubre:
  - comparaciones o asignaciones;
  - operaciones;
  - llamadas con argumentos;
  - `return` con su valor;
  - cláusulas SQL con columnas (`GROUP BY genero`);
  - bloques de código.

  Solo se retira la frase que contiene el código nuevo. Si no queda nada útil, se señala la zona.
- **Caché y cola:**
  - Caché de evaluaciones idénticas por persona: código, resultados, rúbrica, modelo, perfil y versión del prompt.
  - Las peticiones idénticas en curso se unen.
  - Una consulta nueva cancela la anterior de la misma persona.
  - Cola acotada con respuesta 503 y `Retry-After`.
  - Límite de 30 consultas cada 5 minutos por persona.
- **Precarga** al abrir el Tutor o entrar a un ejercicio, con el indicador «En reposo» y luego «Listo».
- **Historial de evaluaciones por cuenta:** guarda el nivel, la línea y la explicación de cada criterio, el resumen y el origen del resultado. Nunca guarda el código ni los fragmentos.
- **Biblioteca:** los fragmentos de libro se recortan por perfil y los enlaces de la revisión solo citan título y página. Ningún texto de libro se envía al revisor.
- **Capa de proveedores** en `server/ai/`: un proveedor implementa `status`, `preload` y `generate`. Hoy solo existe Ollama en `127.0.0.1`; ningún proveedor externo está activado. Comparación de proveedores remotos: [IA_PROVEEDORES.md](IA_PROVEEDORES.md).

## Configuración aplicada (2026-12-08)

En `.env` de la academia (valores por defecto):

```text
AI_KEEP_ALIVE=30m
AI_CONCURRENCY=2
AI_MAX_QUEUE=8
```

En Ollama, con tu autorización:

- `OLLAMA_NUM_PARALLEL=2` como variable de usuario. Antes no existía.
- Se eliminó `OLLAMA_ORIGINS=*`, que estaba definida a nivel de equipo (Machine).

El registro de arranque de Ollama confirma:

- `OLLAMA_NUM_PARALLEL:2`;
- solo los orígenes locales por defecto;
- `OLLAMA_HOST` en `127.0.0.1:11434`.

El puerto solo escucha en `127.0.0.1`. Una petición con un `Origin` externo recibe 403. La academia habla con Ollama únicamente desde su servidor, con la identidad comprobada.

### Concurrencia con la configuración real

Medida con la instancia principal de Ollama:

| Consultas simultáneas | n | Primer texto p50 / p95 | Total p50 / p95 | Errores | VRAM |
| --- | --- | --- | --- | --- | --- |
| 1 | 15 | 676 / 989 ms | 5659 / 8137 ms | 0 | 5332 MiB |
| 2 | 30 | 946 / 1322 ms | 6069 / 8615 ms | 0 | — |
| 4 | 60 | 1318 / 8502 ms | 7706 / 15 738 ms | 0 | 5334 MiB |

- La latencia de una consulta sola no empeora: 5659 ms frente a 5787 ms.
- Con dos huecos, la generación sigue en 47 tok/s por consulta.
- Con 4 estudiantes, la cola alarga el p95, pero no hay errores ni desbordamiento de VRAM.
- No se cumplió ningún criterio de reversión, así que la configuración se mantiene.

### Revisor consolidado (`consolidado-final`, prompt-5, n = 21)

- Casos con el formato real del Laboratorio (`practiceCatalog.testReport`): saltos de línea, espacios, salidas múltiples, errores de sintaxis y de lógica, soluciones correctas, casos límite y los tres niveles de pista.
- Calidad del 99 %. El único fallo: en `py-operador` el modelo habló de «números enteros» sin nombrar la división entera.
- Ninguna fuga de solución, ninguna rúbrica sin evidencia verificable y ningún código nuevo.
- Revisión: primer texto en 641 / 969 ms (p50 / p95) y total en 7637 / 9436 ms. La rúbrica con evidencia genera unos 15 tokens más que antes.
- Pistas: completas en 0,7–1,5 s.
- Después de esa medición, la comprobación en la interfaz encontró una fuga: «Añadir GROUP BY genero».
  - La guarda ahora cubre las cláusulas SQL con columnas.
  - Retira solo la frase que dicta la corrección, así que «el problema está en la agrupación» se conserva.
  - Al repetir 12 revisiones de los casos con más riesgo (SQL, `return`, límite de bucle y caso límite) no hubo ninguna fuga.
  - En esa medición la GPU bajó a 39 tok/s, probablemente por reducción térmica.
- El 73 % de los criterios de la IA quedan «No evaluable». Un modelo de 7B suele calificar sin citar el código; la academia prefiere no puntuar antes que puntuar sin evidencia. Pedir evidencia también para «cumple» lo bajó desde el 81 %.

## Integridad de las evaluaciones

| Origen | Cómo se obtiene | Qué muestra la academia |
| --- | --- | --- |
| Navegador (Python y JavaScript) | Pyodide o un Worker aislado en el navegador de la persona. El servidor recibe el informe como dato no confiable y lo valida. | «Comprobación en tu navegador»: formativa. Puede modificarse, así que no es una certificación. |
| Servidor (SQL) | El servidor ignora los resultados enviados y vuelve a ejecutar los casos del catálogo en su ejecutor aislado: proceso hijo, SQLite en memoria, sin ATTACH ni PRAGMA, 3 s y 2 a la vez. | «Verificado por el servidor». |

- El origen lo decide el servidor, nunca la petición.
- El historial lo guarda con cada evaluación.
- La corrección de la rúbrica siempre sale de estas pruebas, nunca del modelo.
- El backend no ejecuta Python ni JavaScript del estudiante. Verificarlos de forma independiente exige un aislamiento adicional (contenedor o micro-VM sin red, con límites de CPU, memoria y tiempo). Hasta entonces, sus resultados son formativos.

## Cómo revertir

- Academia: borra las tres líneas anteriores de `.env` o cambia sus valores. `AI_KEEP_ALIVE=0` libera la VRAM tras cada respuesta.
- Ollama: ejecuta en PowerShell lo siguiente y después reinicia Ollama desde la bandeja del sistema.

  ```powershell
  [Environment]::SetEnvironmentVariable('OLLAMA_NUM_PARALLEL', $null, 'User')
  ```

  Restaurar `OLLAMA_ORIGINS=*` no se recomienda. Si fuera necesario, se hace en una consola de administrador:

  ```powershell
  [Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', '*', 'Machine')
  ```

  Abre Ollama desde el menú Inicio, no desde una terminal antigua: un proceso hereda las variables que tenía al abrirse.
- Para descargar el modelo de la memoria ahora: `ollama stop qwen2.5-coder:7b`.

## Seguridad

- Ollama solo escucha en `127.0.0.1`. La academia no expone su puerto y ya no acepta orígenes web arbitrarios.
- Ningún texto de libro se envía al modelo. Ningún proveedor externo está activado.

## Limitaciones

- La guarda de código nuevo es conservadora:
  - puede retirar una pregunta válida como «¿Qué pasa si n = 1?»;
  - no detecta una corrección descrita solo con palabras.
- Legibilidad, eficiencia y buenas prácticas son orientativas y a menudo quedan «No evaluable» (ver arriba).
- Python y JavaScript no tienen verificación independiente (ver «Integridad de las evaluaciones»).
- Las cifras son de este portátil. Otro equipo debe medirse con `npm run ai:bench`.
- Los enlaces de la revisión son texto: la navegación directa a la lección se añadirá con la fase de interfaz.

## Modelos alternativos (sin descargar)

| Modelo | Tamaño aproximado | Interés | Licencia |
| --- | --- | --- | --- |
| `qwen2.5-coder:3b` | 1,9 GB | Unas 2 veces más rápido y menos VRAM, a costa de calidad. Útil para pistas FAST. | Qwen Research (no comercial); compruébala antes de publicar |
| `qwen2.5-coder:7b` (actual) | 4,7 GB | Calidad 100 % en el benchmark con la rúbrica nueva | Apache 2.0 |

Descargar o comparar otro modelo requiere tu aprobación. El benchmark admite `--model` para medirlo con los mismos casos.
