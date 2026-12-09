# Análisis estático para el Reviewer

Estado: **implementado en 05B** (2026-12-08) para Python. Esta página conserva la propuesta original; las diferencias con lo construido están en «Implementación» al final. No activa proveedores externos, Neon ni correo.

## Objetivo

Añadir una tercera fuente de evidencia entre las pruebas (objetivas) y el modelo local (cualitativo). Esa fuente debe ser comprobable y no inventar nada. Debe responder preguntas que las pruebas no ven, por ejemplo: «¿usaste `while` como pide el enunciado?», «¿la función devuelve el valor o solo lo imprime?» o «¿hay un ciclo que nunca cambia su condición?».

## Reglas

1. **Solo hechos con línea.** Cada hallazgo indica la regla, la línea y el fragmento que lo demuestra. Sin evidencia, el criterio queda como «sin evidencia», nunca con una puntuación.
2. **Tres capas separadas en la interfaz:**
   - pruebas (✓/✗ por caso);
   - análisis estático («cumple / no cumple la restricción X»);
   - comentario del modelo (formativo).

   El modelo recibe los hallazgos como contexto, pero no puede contradecirlos. La misma guarda que ya usa `finalizeReview` para las pruebas se aplicaría a los hallazgos.
3. **No se ejecuta código para analizarlo.** En Python, `ast.parse` solo construye el árbol. Se ejecuta con `python -I` en un proceso hijo con tiempo máximo, o en Pyodide dentro de `sandbox.html`. El código del estudiante no sale del equipo.
4. **Restricciones declaradas por ejercicio.** Cada ejercicio declara en `problems.js` qué comprobar, por ejemplo `checks: ['usa:while', 'prohibe:max', 'funcion:promedio:return']`. Las reglas genéricas, como un ciclo `while True` sin `break`, se aplican a todos.

## Primeras reglas (Python)

| Regla | Árbol (`ast`) | Ejercicios |
|---|---|---|
| `usa:while` / `usa:for` | existe `ast.While` / `ast.For` | talleres de ciclos |
| `prohibe:<función>` | `ast.Call` con nombre `max`, `sorted`, `str`… | mayor-de-tres, digitos |
| `funcion:<nombre>:return` | `FunctionDef` con `ast.Return` con valor | talleres de funciones |
| `sin-input-en-funcion` | ningún `input()` dentro de `FunctionDef` | promedio-func |
| ciclo sin salida | `while` cuya condición no usa ninguna variable asignada dentro del bloque | todos |
| variable sin usar | `ast.Name` con `Store` y sin `Load` posterior | todos (solo informativa) |

JavaScript y SQL: lo mismo, con un analizador ya incluido en el proyecto o con `EXPLAIN` de SQLite. Añadir una dependencia nueva requiere aprobación.

## Dónde encaja

- `server/ai/review.mjs`: antes de `reviewMessages`, se añaden los hallazgos a `objective` (contexto reducido, un renglón por hallazgo).
- `assets/js/tutor.js`: se muestran como una lista «Restricciones del enunciado», separada de los casos y del comentario.
- Pruebas: un programa correcto y uno incorrecto por regla, más una prueba de que un criterio sin hallazgos se muestra como «sin evidencia».

## Implementación (05B)

- **Herramientas existentes:** el proyecto no tenía analizador. `tools/python-trace.py` ejecuta el código para trazarlo, así que no sirve. Ruff, pyflakes, pylint y pycodestyle no están instalados. No se instaló nada.
- **Analizador:** `server/analysis/python_static.py` usa solo `ast.parse` y `compile()` (el código objeto se descarta, nunca se ejecuta). Lo lanza `server/analysis/static.mjs` así:
  - `python -I -X utf8 -B`, con el código por la entrada estándar;
  - entorno mínimo y carpeta temporal;
  - 4 s de tiempo máximo y salida acotada.

  El estudiante no aporta rutas ni argumentos. Si no hay Python, la revisión sigue sin análisis.
- **Ruff:** integración opcional con `RUFF_PATH` (`ruff check --isolated`, código por la entrada estándar). Sus reglas se traducen sin duplicar las de `ast`. Hoy está desactivada porque Ruff no está instalado; instalarlo requiere aprobación.
- **Restricciones por ejercicio:** `checks` en `problems.js` como objeto (`{usa: ['while'], prohibe: ['max'], metodos: [...], funciones: [{nombre, devuelve, sin_imprimir}]}`). 8 de los 28 talleres de Python las declaran.
- **Revisión:**
  - requisitos, legibilidad y buenas_practicas toman la evidencia de la herramienta (`fuente: 'estatico'`) cuando existe;
  - un «cumple» por ausencia de hallazgos dice qué se comprobó, y en buenas prácticas no se da si hay un error posible o una restricción incumplida;
  - la legibilidad no se califica si no hay nombres propios;
  - eficiencia sigue siendo de la IA y la corrección, de las pruebas;
  - las convenciones de estilo llevan `convencion: true` y nunca cuentan como error funcional;
  - el modelo recibe los hechos y se retiran sus afirmaciones que los contradicen.

## Medición (05B, 2026-12-08)

`npm run ai:review-eval -- --repeat 2` revisa 12 programas (correctos, parciales, que imprimen en vez de devolver, con error de sintaxis, que incumplen una restricción o con nombres en camelCase) con el mismo modelo local y el mismo servidor, con y sin analizador. Las etiquetas de referencia se escribieron antes de ejecutar. Los resultados se guardan en `.local/ai-bench/`.

| Métrica (24 revisiones por variante) | Sin análisis | Con análisis |
| --- | --- | --- |
| Cobertura de la rúbrica | 50,0 % | 67,5 % |
| Cobertura de los criterios cualitativos | 37,5 % | 59,4 % |
| Criterios con evidencia de la herramienta | 0 | 30 |
| Etiquetas de referencia evaluadas / acertadas (de 20) | 9 / 5 | 20 / 20 |
| Afirmaciones falsas publicadas | 5 | 0 |
| Tiempo medio por revisión | 9,9 s | 10,1 s |

Límites:

- La muestra es pequeña.
- Las etiquetas cubren lo que la herramienta puede comprobar, así que el acuerdo del 100 % no mide la precisión general de la IA.
- Eficiencia casi nunca tiene evidencia y sigue «sin evaluar».
- Las afirmaciones falsas se cuentan con patrones (falta de `return`, «no devuelve», «no funciona») y pueden escaparse formulaciones nuevas.
