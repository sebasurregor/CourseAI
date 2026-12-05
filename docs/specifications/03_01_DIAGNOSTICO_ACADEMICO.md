# Especificación Técnica Consolidada — Etapa 3.1: Diagnóstico Académico y Perfil de Aprendizaje

**Estado:** Aprobada conceptualmente (fuente compartida de verdad para desarrollo y auditoría).  
**Ámbito:** Plataforma web estática *Mi Roadmap de Programación*.  
**Alineación multi-agente:** Este documento fija el contrato común para OpenAI Codex, Google Antigravity (Gemini), Claude y revisiones del usuario. Ningún agente debe rediseñar esta arquitectura ni alterar `localStorage` sin aprobación previa.

---

## 1. Propósito y principios rectores

Evolucionar *Mi Roadmap de Programación* desde una guía estática con autoevaluación simple hacia una plataforma educativa personalizada capaz de:

1. Recopilar un perfil académico ligero y no sensible mediante pasos breves y progresivos.
2. Evaluar comprensión real de fundamentos de programación por competencias, diferenciando explícitamente **nivel declarado** (autopercepción), **dominio demostrado en diagnóstico** (evidencia inicial) y **práctica autónoma** (ejercicios y proyectos escritos desde cero).
3. Recomendar una ruta personalizada, determinista y explicable (fase inicial, temas prioritarios, ejercicios, recursos y una única siguiente actividad concreta) sin bloquear nunca el acceso libre al roadmap completo.
4. Preservar el 100 % de las funcionalidades existentes, los identificadores actuales y el progreso guardado en `localStorage` bajo `miRoadmapProgramacionV1`.

---

## 2. Arquitectura modular (compatible con `file://`)

La aplicación permanece como **HTML, CSS y JavaScript vanilla** separados, sin frameworks, sin bundler, sin dependencias externas obligatorias, sin backend, sin llamadas externas con datos del estudiante y sin uso de `eval()` ni `new Function()`.

### 2.1 Módulos JavaScript y orden de carga

En lugar de ES Modules (`<script type="module">`), que fallan por CORS al abrir `index.html` directamente con `file://`, los módulos se cargan en `index.html` mediante scripts clásicos con `defer` en orden estricto:

```html
<script src="assets/js/storage.js" defer></script>
<script src="assets/js/diagnostic-bank.js" defer></script>
<script src="assets/js/recommender.js" defer></script>
<script src="assets/js/app.js" defer></script>
```

### 2.2 Comunicación mediante namespace clásico

Cada módulo se encapsula en una IIFE y registra su API pública bajo el único espacio de nombres global `window.RoadmapApp`:

| Archivo | Namespace | Responsabilidades |
|---|---|---|
| `assets/js/storage.js` | `window.RoadmapApp.storage` | Esquema canónico v2, valores predeterminados, migración aditiva e idempotente v1→v2, validación estricta de importación/exportación, lectura y escritura segura en `localStorage`. |
| `assets/js/diagnostic-bank.js` | `window.RoadmapApp.diagnosticBank` | Definición versionada (`bankVersion: 1`) de las 8 competencias, 24 preguntas (16 principales + 8 de profundización) y mapas explícitos hacia fases, temas, proyectos, ejercicios y recursos reales. |
| `assets/js/recommender.js` | `window.RoadmapApp.recommender` | Evaluación matemática por competencias (4 estados), tabla determinista de recomendación (R0–R11), resolución de conflictos con progreso histórico y generación de explicaciones verificables. |
| `assets/js/app.js` | Consumidor UI | Conserva las estructuras originales del roadmap (`phases`, `weeks`, `exercises`, `diagnostics`, `platforms`, `books`, `skillshare`, `languages`, `specializations`) y gestiona DOM, estado en memoria, eventos y renderizado. |

**Soporte para pruebas unitarias en Node sin dependencias:** los módulos puros (`storage.js`, `diagnostic-bank.js`, `recommender.js`) exponen exportación dual opcional (`if (typeof module !== 'undefined' && module.exports) module.exports = api;`) para ejecutarse directamente con `node` en entornos aislados.

---

## 3. Flujo UX definitivo

### 3.1 Principios de experiencia de usuario
- **Una pregunta principal por pantalla**, evitando formularios largos y bloques densos de texto.
- **Indicadores claros de avance** en cada flujo (perfil y evaluación).
- **Lenguaje claro, cercano y en español**, sin gamificación punitiva ni presión.
- **Diseño responsive** adaptable a móvil (`≤ 760px`), tableta (`761–1050px`) y escritorio (`> 1050px`).
- **Accesibilidad:** controles semánticos nativos (`<fieldset>`, `<legend>`, radios/checkboxes), navegación completa por teclado, foco visible (`:focus-visible`), estados comprensibles sin depender solo del color y respeto a `prefers-reduced-motion`.
- **Nunca bloqueante:** botones de continuar, regresar, omitir, pausar, editar y revisar antes de confirmar en todo momento.

### 3.2 Bloque 1 — Perfil académico (4 pasos progresivos + revisión previa)

1. **Paso 1/4 · Nivel declarado:**
   - Opciones: `scratch` (Desde cero), `basic` (Básico), `solid_basic` (Básico sólido), `intermediate` (Intermedio).
   - Aclara que es solo un punto de partida declarado y que el dominio real se comprueba aparte.
2. **Paso 2/4 · Lenguajes, prioridades (máx. 2) y experiencia opcional:**
   - **Selección de lenguajes:** multi-selección entre los lenguajes soportados (`python`, `javascript`, `go`, `rust`).
   - **Pregunta explícita de lenguajes prioritarios (`priorityLanguages`):** permite elegir **0, 1 o máximo 2** lenguajes prioritarios simultáneos entre los seleccionados (por ejemplo: `["python", "javascript"]`, `["python"]`, `["go"]`, o `[]` si todavía no decide). **No se asume nunca que Python sea principal ni que JavaScript sea secundario.** Los demás lenguajes seleccionados se conservan como lenguajes de interés o estudio futuro.
   - **Experiencia individual por lenguaje (opcional):** revelación progresiva solo para los lenguajes seleccionados, con opciones `intro`, `basic`, `intermediate` y el estado explícito **`not_sure`** (*«No estoy seguro / Prefiero no indicar»*).
3. **Paso 3/4 · Objetivos de aprendizaje:**
   - Hasta 2 objetivos (fundamentos, materias universitarias, resolver ejercicios sin tutoriales, construir proyecto de portafolio, explorar especializaciones) o **`undecided`** (*«Todavía no definidos»*).
4. **Paso 4/4 · Disponibilidad semanal:**
   - Opciones realistas sin culpa (`2-4h`, `5-7h`, `8-10h`, `10+h`) o **`undecided`** (*«Todavía no definida»*), más duración habitual de sesión opcional (`30`, `45-60`, `75` min o sin definir).
5. **Pantalla de revisión del perfil antes de confirmar:**
   - Resumen compacto de los 4 pasos con botón `Editar` junto a cada bloque y salidas claras: `← Regresar`, `Guardar e ir al diagnóstico →` o `Guardar y explorar el roadmap`.

### 3.3 Bloque 2 — Centro de Diagnóstico (`#view-diagnostico`)

Conviven dos módulos independientes y opcionales (nunca se obliga al estudiante a completar las 28 preguntas combinadas ni las 36 totales):

1. **Módulo principal · Evaluación de conocimientos por competencias:**
   - **16 preguntas principales** (2 por cada una de las 8 competencias) + **8 preguntas adicionales de profundización** bajo demanda (1 por competencia).
   - Una pregunta por pantalla con barra de avance, conmutador visual del ejemplo (`Pseudocódigo` / `Python` / `JavaScript`, sin ejecutar código) y etiqueta visible del tipo cognitivo (**Comprensión**, **Razonamiento** o **Aplicación guiada**).
   - Opción explícita **«No lo sé»** en todas las preguntas y botón **«Saltar esta competencia (marcar como no evaluada)»**.
   - Guardado automático incremental para pausar y retomar donde quedó.
   - **Pantalla de revisión antes de finalizar:** muestra resumen por competencia (respondidas, «No lo sé», saltadas/pendientes), advierte si alguna competencia tiene solo 1 respuesta (evidencia insuficiente para base sólida) y permite editar cualquier respuesta antes de ver los resultados.
2. **Módulo independiente y opcional · Autoevaluación clásica (12 preguntas existentes):**
   - Conserva íntegramente los 12 enunciados de `diagnostics` en `assets/js/app.js` y sus valores en `state.diagnosis[0..11]`.
   - No es obligatorio completarlo para usar la evaluación de competencias, ni viceversa.

### 3.4 Bloque 3 — Resultados y Ruta Personalizada (persistente al recargar)

- Cabecera dual que separa visualmente **Nivel declarado** y **Dominio demostrado en diagnóstico**.
- Matriz de las 8 competencias con 4 estados accesibles (icono + etiqueta + color + evidencia exacta `c/n`) y acciones rápidas para evaluar, profundizar (3.ª pregunta) o re-evaluar una competencia.
- Recomendaciones personalizadas con explicación verificable («¿Por qué te recomendamos esto?»): fase inicial, temas prioritarios, refuerzo en paralelo (si aplica por conflicto con progreso histórico), ejercicios sugeridos, libros/recursos y **una única siguiente actividad concreta**.

---

## 4. Modelo de datos canónico único (v2)

- **Clave `localStorage`:** `miRoadmapProgramacionV1` (sin cambios).
- **Propiedades v1 preservadas en la raíz:** `checks`, `quizPassed`, `quizScores`, `diagnosis` y `notes` (**siempre como `string`**, nunca objeto).
- **Propiedades nuevas exclusivas de v2:** `schemaVersion` (`2`), `profile` y `competencyAssessment` (no se utiliza `assessment`).
- **Datos derivados en memoria:** los resúmenes por competencia y las recomendaciones se calculan deterministamente en tiempo de ejecución desde el estado y el banco versionado; no se duplican en `localStorage`.

### 4.1 Estado predeterminado para un usuario nuevo (sin datos previos)

> **Aclaración obligatoria:** el estado predeterminado de cualquier usuario nuevo comienza vacío y sin asumir nivel, lenguajes ni prioridades. Los perfiles ilustrativos usados en ejemplos de diseño **no** son valores predeterminados.

```json
{
  "schemaVersion": 2,
  "checks": {},
  "quizPassed": {},
  "quizScores": {},
  "diagnosis": {},
  "notes": "",
  "profile": {
    "status": "not_started",
    "updatedAt": null,
    "declaredLevel": null,
    "languages": [],
    "priorityLanguages": [],
    "goals": [],
    "goalsStatus": "undecided",
    "weeklyAvailability": null,
    "availabilityStatus": "undecided",
    "sessionMinutes": null
  },
  "competencyAssessment": {
    "bankVersion": 1,
    "status": "not_started",
    "updatedAt": null,
    "preferredCodeView": "pseudo",
    "answers": {},
    "skippedCompetencies": []
  }
}
```

### 4.2 Perfil ilustrativo de referencia (solo ejemplo de diseño y pruebas)

Ejemplo usado durante el diseño UX para validar el caso de nivel `basic`, Python y JavaScript como prioridades compartidas, objetivos/disponibilidad aún sin definir y competencias sin evaluar (**editable por el usuario y nunca pre-cargado como valor por defecto**):

```json
{
  "schemaVersion": 2,
  "checks": {},
  "quizPassed": {},
  "quizScores": {},
  "diagnosis": {},
  "notes": "",
  "profile": {
    "status": "in_progress",
    "updatedAt": null,
    "declaredLevel": "basic",
    "languages": [
      { "id": "python", "experience": "not_sure" },
      { "id": "javascript", "experience": "not_sure" }
    ],
    "priorityLanguages": ["python", "javascript"],
    "goals": [],
    "goalsStatus": "undecided",
    "weeklyAvailability": null,
    "availabilityStatus": "undecided",
    "sessionMinutes": null
  },
  "competencyAssessment": {
    "bankVersion": 1,
    "status": "not_started",
    "updatedAt": null,
    "preferredCodeView": "pseudo",
    "answers": {},
    "skippedCompetencies": []
  }
}
```

### 4.3 Contrato estricto de campos

- **Lenguajes soportados (`SUPPORTED_LANGUAGES`):** `["python", "javascript", "go", "rust"]`.
- **`profile.status`:** `"not_started" | "in_progress" | "completed" | "skipped"`.
- **`profile.declaredLevel`:** `null | "scratch" | "basic" | "solid_basic" | "intermediate"`.
- **`profile.languages`:** arreglo sin duplicados de `{ id, experience }`, donde `id ∈ SUPPORTED_LANGUAGES` y `experience ∈ {"intro", "basic", "intermediate", "not_sure"}`.
- **`profile.priorityLanguages`:** arreglo de IDs únicos, `0 <= length <= 2`, subconjunto de los IDs presentes en `profile.languages`. Ejemplos válidos: `["python", "javascript"]`, `["python"]`, `["go"]`, `[]`.
- **`profile.goalsStatus` / `profile.availabilityStatus`:** `"defined" | "undecided"`.
- **`competencyAssessment.status`:** `"not_started" | "in_progress" | "completed"`.
- **`competencyAssessment.preferredCodeView`:** `"pseudo" | "python" | "javascript"`.
- **`competencyAssessment.answers[questionId]`** almacena **exclusivamente** los 3 datos propios de la respuesta del estudiante:
  - Opción seleccionada: `{ "selectedOptionId": "opt_b", "isDontKnow": false, "answeredAt": "ISO-8601" }`
  - «No lo sé»: `{ "selectedOptionId": null, "isDontKnow": true, "answeredAt": "ISO-8601" }`
  - **Prohibido duplicar** `isCorrect`, `competencyId`, `tier` o `cognitiveType` dentro de `answers`. Todos estos metadatos se derivan en tiempo de ejecución desde `diagnostic-bank.js` según `bankVersion`.

---

## 5. Reglas matemáticas de evaluación

Para cada competencia $k \in \{1, \dots, 8\}$ con banco $Q_k$ ($|Q_k| = 3$: 2 principales + 1 de profundización), las respuestas presentes en `competencyAssessment.answers` se cruzan con `diagnostic-bank.js` (`isCorrect = !ans.isDontKnow && ans.selectedOptionId === q.correctOptionId`) en cuatro conteos disjuntos:

- $c_k$: respuestas **correctas** (evidencia positiva).
- $w_k$: respuestas **incorrectas** (`!isDontKnow && !isCorrect`) (cuenta como intento y evidencia para reforzar).
- $d_k$: respuestas **«No lo sé»** (`isDontKnow === true`) (cuenta como intento, **no** como respuesta correcta).
- $s_k$: preguntas **saltadas o no respondidas** (ausentes en `answers`) (**no** cuentan como intento).

### 5.1 Denominador y precisión

$$n_k = c_k + w_k + d_k \qquad\qquad p_k = \begin{cases} \text{null} & \text{si } n_k = 0 \\ \dfrac{c_k}{n_k} & \text{si } n_k > 0 \end{cases}$$

### 5.2 Clasificación formal (partición exhaustiva)

$$\text{estado}(k) = \begin{cases}
\texttt{not\_evaluated} & \text{si } n_k = 0 \\
\texttt{mastered\_diagnostic} & \text{si } c_k \ge 2 \;\land\; p_k \ge 0.85 \;\land\; d_k = 0 \\
\texttt{needs\_reinforcement} & \text{si } n_k \ge 1 \;\land\; \big(c_k = 0 \;\lor\; p_k < 0.50\big) \\
\texttt{partial} & \text{en todo otro caso con } n_k \ge 1
\end{cases}$$

### 5.3 Tabla exhaustiva de casos límite ($|Q_k| = 3$)

| Intentos $n_k$ | Tupla $(c_k, w_k, d_k)$ | Precisión $p_k$ | Estado resultante | Sub-señal pedagógica |
|---|---|---|---|---|
| $0$ | $(0,0,0)$ | `null` | `not_evaluated` | Sin intentos (o competencia saltada). |
| $1$ | $(1,0,0)$ | $100\%$ | **`partial`** | Regla anti-falso-dominio: $c_k = 1 < 2$ (`insufficient_evidence`). |
| $1$ | $(0,1,0)$ | $0\%$ | `needs_reinforcement` | Error conceptual (`misconception`). |
| $1$ | $(0,0,1)$ | $0\%$ | `needs_reinforcement` | Desconocimiento declarado (`knowledge_gap`). |
| $2$ | $(2,0,0)$ | $100\%$ | **`mastered_diagnostic`** | Cumple $c_k \ge 2$, $p_k \ge 0.85$ y $d_k = 0$. |
| $2$ | $(1,1,0)$ | $50\%$ | `partial` | Evidencia mixta ($0.50 \le p_k < 0.85$). |
| $2$ | $(1,0,1)$ | $50\%$ | `partial` | Laguna parcial ($p_k = 0.50$ y $d_k = 1$). |
| $2$ | $(0,2,0), (0,1,1), (0,0,2)$ | $0\%$ | `needs_reinforcement` | $c_k = 0$. |
| $3$ | $(3,0,0)$ | $100\%$ | **`mastered_diagnostic`** | Base sólida confirmada. |
| $3$ | $(2,1,0)$ | $66.7\%$ | `partial` | $p_k < 0.85$. |
| $3$ | $(2,0,1)$ | $66.7\%$ | `partial` | $p_k < 0.85$ y $d_k = 1$. |
| $3$ | $(1,2,0), (1,1,1), (1,0,2)$ | $33.3\%$ | `needs_reinforcement` | $p_k < 0.50$. |
| $3$ | $(0,3,0), (0,2,1), (0,1,2), (0,0,3)$ | $0\%$ | `needs_reinforcement` | $c_k = 0$. |

*(Nota matemática: con 2 o 3 ítems por competencia, $p_k \ge 0.85$ equivale en la práctica a $2/2$ o $3/3$, ya que $2/3 = 66.7\% < 85\%$. La fórmula permanece generalizada para bancos futuros más amplios, donde p. ej. $(6,1,0) \Rightarrow 85.7\%, d_k = 0 \to$ `mastered_diagnostic`, mientras $(6,0,1) \Rightarrow d_k = 1 \to$ `partial`.)*

---

## 6. Banco de 24 preguntas y terminología cognitiva

| Módulo | Cantidad | Carácter |
|---|---|---|
| Evaluación principal (`tier: "core"`) | **16 preguntas** (2 por competencia) | Opcional, pausable y saltable por competencia. |
| Profundización (`tier: "deepening"`) | **8 preguntas** (1 por competencia) | Bajo demanda para confirmar o profundizar. |
| Autoevaluación clásica (`diagnostics[0..11]`) | **12 preguntas existentes** | Módulo independiente y opcional (`state.diagnosis`). |

### Categorías cognitivas estrictas
- **Comprensión (`comprehension`):** lectura, interpretación y trazado paso a paso de código/pseudocódigo.
- **Razonamiento (`reasoning`):** análisis de errores lógicos, casos límite y elección fundamentada de estructuras o decisiones.
- **Aplicación guiada (`guided_application`):** completar una condición o línea clave entre opciones, seleccionar el caso de prueba que expone un defecto o elegir la secuencia correcta de pasos lógicos. **Nunca se presenta como programación escrita desde cero**, la cual se valida con los ejercicios y proyectos del roadmap.

| Competencia (`id`) | `core` 1 | `core` 2 | `deepening` 3 |
|---|---|---|---|
| `variables_tipos` | Comprensión (tipos y conversión) | Razonamiento (reasignación y estado) | Aplicación guiada (elegir conversión segura) |
| `operadores_expresiones` | Comprensión (precedencia y `%`) | Razonamiento (condición `AND`/`OR`/`NOT`) | Aplicación guiada (completar validación `0..5`) |
| `condicionales` | Razonamiento (límite `>` vs `>=`) | Comprensión (ramas `if/elif/else`) | Aplicación guiada (completar rama excluyente) |
| `ciclos` | Comprensión (trazado de acumulador) | Razonamiento (condición de parada en `while`) | Aplicación guiada (elegir secuencia de ciclo validador) |
| `funciones` | Razonamiento (`print` vs `return`) | Comprensión (parámetros y alcance local) | Aplicación guiada (completar retorno de función pura) |
| `estructuras_datos` | Razonamiento (lista vs diccionario vs conjunto) | Comprensión (acceso/actualización clave-valor) | Aplicación guiada (elegir bloque para filtrar duplicados) |
| `algoritmos_logica` | Razonamiento (casos límite: vacío/empates) | Comprensión (orden en búsqueda binaria) | Aplicación guiada (elegir orden de pasos de búsqueda/máximo) |
| `depuracion_lectura` | Comprensión (localizar bug *off-by-one*) | Razonamiento (interpretar error de tipo/índice) | Aplicación guiada (elegir caso de prueba que expone el fallo) |

---

## 7. Correspondencia real con fases, temas, proyectos, ejercicios y recursos

Mapa verificado directamente sobre los arreglos actuales de `assets/js/app.js` (sin reordenar ni renombrar ningún identificador existente):

### 7.1 Mapeo de las 8 competencias

| Competencia | Fases y temas reales (`pX_tY`) | Proyectos reales | Ejercicios reales (`e0..e25`) | Recursos reales (índices exactos) |
|---|---|---|---|---|
| `variables_tipos` | Fase 1: `p1_t2`, `p1_t3`; Fase 5 (JS): `p5_t1` | `p1_project` | `e0`, `e1`, `e6` | Py: `books[0,1]`, `platforms[0]`, `skillshare[0]` · JS: `books[3,4]`, `platforms[3]`, `skillshare[2]` |
| `operadores_expresiones` | Fase 1: `p1_t2`, `p1_t3`, `p1_t4`; Fase 5 (JS): `p5_t1` | `p1_project` | `e1`, `e2`, `e4`, `e5`, `e6`, `e14` | Py: `platforms[2,0]`, `books[1]` · JS: `books[4]`, `platforms[3,1]` |
| `condicionales` | Fase 1: `p1_t4`; Fase 5 (JS): `p5_t1` | `p1_project` | `e1`, `e2`, `e3`, `e4`, `e6`, `e9` | Py: `platforms[2]`, `skillshare[0]`, `books[0]` · JS: `skillshare[2]`, `books[3]`, `platforms[3]` |
| `ciclos` | Fase 1: `p1_t5`; Fase 2: `p2_t0`, `p2_t4`; Fase 5 (JS): `p5_t1` | `p1_project`, `p2_project` | `e5`, `e7`, `e9`, `e10`, `e11`, `e14`, `e15` | Py: `platforms[2,0]`, `books[0]` · JS: `books[3,4]`, `platforms[1]` |
| `funciones` | Fase 1: `p1_t6`; Fase 2: `p2_t6`; Fase 3: `p3_t0`; Fase 5 (JS): `p5_t1` | `p1_project`, `p3_project` | `e6`, `e8`, `e13`, `e14`, `e16`, `e20` | Py: `books[1]`, `platforms[0,1]` · JS: `books[3,4]`, `platforms[1]` |
| `estructuras_datos` | Fase 2: `p2_t0..t4`, `p2_t6`; Fase 3: `p3_t1`; Fase 5 (JS): `p5_t2` | `p2_project`, `p3_project`, `p5_project` | `e7`, `e8`, `e10..e14`, `e16`, `e17`, `e23` | Py: `books[0,2]`, `platforms[1,4]` · JS: `books[3,4]`, `platforms[3]` · General: `books[5]` |
| `algoritmos_logica` | Fase 1: `p1_t0`, `p1_t1`; Fase 2: `p2_t5..t7`; Fase 3: `p3_t0`, `p3_t5` | `p1_project`, `p2_project` | `e3`, `e8`, `e10..e12`, `e15`, `e19` | General: `books[5]`, `platforms[4,5,6]` · Py: `books[1]` |
| `depuracion_lectura` | Fase 1: `p1_t7`; Fase 3: `p3_t3..t5`; Fase 5 (DevTools): `p5_t4` | `p1_project`, `p3_project` | `e4`, `e9`, `e19`, `e20`, `e22` | Py: `platforms[0]`, `books[1]` · JS: `platforms[9]`, `books[4]` · Transversal: `platforms[1]` |

### 7.2 Fases complementarias y recursos opcionales
- **Fase 0** (entorno, terminal, Git): prerrequisito operativo (`platforms[8]`, señal `diagnosis['7']` y `declaredLevel === 'scratch'`).
- **Fase 4** (POO: `e18`, `skillshare[1]`), **Fase 5 Web/DOM/Fetch** (`e22`, `e23`, `e25`, `platforms[9]`), **Fase 6 SQL/APIs** (`e21`, `e22`, `e24`, `platforms[7]`, `skillshare[3]`, `diagnosis['9','10']`) y **Fase 7 Integrador** (`e24`, `e25`, `books[6,7]`, `diagnosis['11']`): etapas posteriores guiadas por progreso real y señales opcionales.
- **Go y Rust:** `languages[0]` (Go) y `languages[1]` (Rust). Si están en `priorityLanguages`, se referencian junto con los fundamentos; si solo están en `profile.languages`, se muestran como `Estudio futuro`.
- **Recursos según `priorityLanguages`:** con 1 lenguaje prioritario se priorizan sus recursos; con 2 se equilibran ambos sin jerarquía impuesta; con `[]` se ofrecen recursos generales o del conjunto elegido en `profile.languages`.

---

## 8. Algoritmo determinista de recomendación (R0–R11)

### 8.1 Entradas observables
- `CORE_P1` = `{variables_tipos, operadores_expresiones, condicionales, ciclos, funciones}` (5); `CORE_P2` = `{estructuras_datos, algoritmos_logica}` (2); `DEP` = `depuracion_lectura` (1).
- Conteos derivados: `p1Reinforce`, `p1Partial`, `p1Mastered`, `p1Evaluated`, `p2Reinforce`, `p2Partial`, `p2Mastered`, `p2Evaluated`, `evaluatedCount` (`0..8`).
- **Progreso histórico:** `completedPhases` (`phaseCompletion(p) === true`), `projectPhases` (`checked('p'+p+'_project')`), `highestCompleted`, `highestProject`, `firstIncomplete` (`null` si las 8 están completas).
- **Piso de no-retroceso (`noRollbackFloor`):**
  - `null` si `firstIncomplete === null`.
  - Si `highestCompleted >= 0 || highestProject >= 0`: `Math.min(7, Math.max(highestCompleted + 1, highestProject))` (si `highestProject` aún no cerró su fase, se conserva en `highestProject`).
  - `0` si no hay fases completadas ni proyectos entregados.
- **Prerrequisito operativo Fase 0 (`needsPhase0`):** verdadero solo si `!phaseCompletion(0) && !checked('p0_project')` **y** (`diagnosis['7'] === 'no'` **o** (`declaredLevel === 'scratch'` sin checks en Fase 0–1) **o** (`p1Reinforce >= 2 && diagnosis['7'] !== 'si'` sin checks en Fase 0–1)).

### 8.2 Tabla de decisión (evaluada en orden estricto)

| Regla | Condición exacta | Fase recomendada | Acción / nota | Explicación verificable |
|---|---|---|---|---|
| **R0** | `firstIncomplete === null` | `null` (Ruta principal completada) | Explorar especializaciones / portafolio | «Completaste las 8 fases del roadmap principal (criterios, proyectos y quizzes). Tu siguiente paso es elegir una especialización o proyecto de portafolio.» |
| **R1** | `evaluatedCount === 0` y `noRollbackFloor > 0` | `max(firstIncomplete, noRollbackFloor)` | Sugerir diagnóstico opcional | «Conservamos tu avance histórico (hasta Fase {H}). Continúa en Fase {R}; puedes realizar el diagnóstico cuando quieras para detectar brechas puntuales.» |
| **R2** | `evaluatedCount === 0` y `needsPhase0` | **Fase 0** | Invitar a completar perfil si falta | «Aún no has iniciado el diagnóstico y falta confirmar entorno/Git (`Fase 0`). Preparar terminal y repositorio primero evita bloqueos al practicar.» |
| **R3** | `evaluatedCount === 0` y `profile.status !== 'completed'` (`declaredLevel === null`) | **Fase 0** (provisional) | `nextAction` = completar perfil / diagnóstico | «Tu perfil y diagnóstico aún no están completados. Puedes configurar tu perfil en 1 minuto o iniciar por la Fase 0 mientras decides.» |
| **R4** | `evaluatedCount === 0` y `declaredLevel ∈ {'basic','solid_basic','intermediate'}` y `!needsPhase0` | **Fase 1** provisional (o **Fase 2** si `intermediate` con checks en Fase 1) | `nextAction` = iniciar diagnóstico de competencias | «Declaraste nivel {nivel} pero tienes 0/8 competencias evaluadas. Proponemos Fase {R} de forma orientativa hasta comprobar tu dominio en el diagnóstico.» |
| **R5** | `evaluatedCount > 0`, `p1Reinforce >= 2` y `needsPhase0` | `candidate = 0` → aplicar **R11** | Si aplica R11, añadir Fase 0 y brechas de Fase 1 a `parallelReinforcement` | «El diagnóstico detectó {p1Reinforce} competencias de fundamentos en refuerzo y entorno/Git pendiente (`Fase 0`).» |
| **R6** | `evaluatedCount > 0` y (`p1Reinforce >= 1` o `p1Partial >= 2`) | `candidate = 1` → aplicar **R11** | Priorizar `CORE_P1` en refuerzo/parcial | «Detectamos {p1Reinforce} competencia(s) en refuerzo y {p1Partial} parcial(es) en fundamentos ({lista}). Conviene afianzarlas en Fase 1 antes de avanzar.» |
| **R7** | `evaluatedCount ∈ 1..7`, `p1Reinforce === 0` y `p1Evaluated < 5` | Si `p1Mastered >= 3 && (p2Reinforce >= 1 || p2Partial >= 1)` → `candidate = 2`; si no → `candidate = 1` → aplicar **R11** | Invitar a evaluar competencias `not_evaluated` de `CORE_P1` | «Tu diagnóstico está parcialmente completado ({evaluatedCount}/8). Con la evidencia actual sugerimos Fase {R} y evaluar las competencias pendientes ({lista}).» |
| **R8** | `p1Reinforce === 0`, `p1Mastered >= 4`, `p1Partial <= 1` y (`p2Reinforce >= 1` o `p2Partial >= 1` o `p2Evaluated < 2`) | `candidate = 2` → aplicar **R11** | Si `p1Partial === 1`, añadir repaso puntual | «Demostraste base sólida en fundamentos ({p1Mastered}/5). El siguiente foco es Fase 2 (estructuras de datos y algoritmos) para consolidar {lista}.» |
| **R9** | `p1Reinforce === 0`, `p1Mastered >= 4`, `p2Mastered === 2`, `DEP === 'needs_reinforcement'` | `candidate = 3` → aplicar **R11** | Repaso puntual de `p1_t7` + `p3_t3..t5` | «Demostraste base sólida en Fases 1 y 2, pero Depuración y lectura requiere refuerzo. Fase 3 (depuración, excepciones y pruebas) ataca directamente esa brecha.» |
| **R10** | `p1Mastered >= 4`, `p2Mastered === 2`, `DEP !== 'needs_reinforcement'` | Según `diagnosis[6..11]` y progreso:<br>• Pruebas (`6`) o archivos (`8`) ≠ `'si'` → `candidate = 3`<br>• Fase 3 cubierta y `!phaseCompletion(4)` → `candidate = 4` (o `5` si `priorityLanguages` incluye `'javascript'` y `diagnosis[10] !== 'si'`)<br>• Fases 3–5 cubiertas y SQL (`9`) o HTTP (`10`) ≠ `'si'` → `candidate = 6`<br>• Otro caso → `candidate = firstIncomplete`<br>Luego aplicar **R11** | Fases previas visibles como «Repaso opcional» | «Demostraste base sólida en las competencias evaluadas de Fases 1 y 2. Según tu avance y señales complementarias, tu mejor punto de entrada es Fase {R}.» |
| **R11 (No-retroceso y conflictos)** | Siempre que `candidate < noRollbackFloor` | **`recommendedPhase = noRollbackFloor`** *(nunca retrocede automáticamente)* | Activa `parallelReinforcement` con brechas detectadas + 1–2 ejercicios puntuales | «Ya completaste fases o entregaste proyectos hasta Fase {H}, por lo que mantenemos tu avance en Fase {R} sin retroceder. En paralelo, el diagnóstico detectó que conviene reforzar {competencias} con {ejercicios}.» |

---

## 9. Plan de iteraciones

1. **Iteración 3.1.1 — Persistencia segura y migración v1→v2** (`docs/specifications/03_01_01_PERSISTENCIA_SEGURA.md`): `assets/js/storage.js`, migración aditiva e idempotente, importación/exportación segura y corrección de `.current` en `pathStrip`.
2. **Iteración 3.1.2 — Perfil académico progresivo:** asistente de 4 pasos (`priorityLanguages`, `not_sure`, `undecided`) + revisión editable.
3. **Iteración 3.1.3 — Banco de 24 preguntas y evaluación paso a paso:** `assets/js/diagnostic-bank.js`, interfaz 1 pregunta por pantalla, revisión previa y conservación del módulo independiente de las 12 preguntas clásicas.
4. **Iteración 3.1.4 — Motor matemático, algoritmo R0–R11 y Panel de Resultados:** `assets/js/recommender.js` y panel persistente de mapa de dominio.
5. **Iteración 3.1.5 — Integración en Inicio/Roadmap/Recursos y Auditoría final:** tarjeta «Tu siguiente paso» explicada, etiquetas de foco, auditoría `frontend-quality-review` y actualización de `README.md` y `CHANGELOG.md`.

---

## 10. Criterios globales de aceptación y pruebas

1. **Compatibilidad total v1→v2:** preservación exacta de `checks`, `quizPassed`, `quizScores`, `diagnosis` y `notes` (`string`) bajo `miRoadmapProgramacionV1`, sin reordenar identificadores existentes.
2. **Rigurosidad de evaluación:** cobertura de 8 competencias (16 `core` + 8 `deepening`), opción «No lo sé», regla anti-falso-dominio ($c_k \ge 2 \land p_k \ge 0.85 \land d_k = 0$) y terminología precisa (*Comprensión*, *Razonamiento*, *Aplicación guiada*).
3. **Personalización explicable y sin retroceso:** cumplimiento determinista de R0–R11 con justificación verificable y preservación de avance histórico.
4. **Seguridad y calidad:** validación estricta de JSON importado, protección contra claves peligrosas (`__proto__`, `constructor`, `prototype`), renderizado seguro (`textContent`), sin `eval`/`new Function`, sin llamadas externas, navegación por teclado y diseño responsive.
5. **Verificación real:** `node --check`, pruebas unitarias en Node con datos sintéticos y almacenamiento aislado, y pruebas manuales en navegador (`http://localhost` y `file://`) antes de declarar cada iteración completada.
