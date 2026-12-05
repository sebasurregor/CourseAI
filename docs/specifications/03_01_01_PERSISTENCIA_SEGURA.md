# Especificación de Iteración 3.1.1 — Persistencia Segura y Migración Compatible v1→v2

**Estado:** Especificación operativa para implementación y auditoría independiente.  
**Documento padre:** `docs/specifications/03_01_DIAGNOSTICO_ACADEMICO.md`.  
**Rama de trabajo prevista:** `feat/diagnostico-personalizado`.

---

## 1. Objetivo y alcance

Establecer una capa de persistencia segura, modular y verificable (`assets/js/storage.js`) sobre la clave existente `miRoadmapProgramacionV1`, resolviendo los defectos de almacenamiento, validación y seguridad detectados en las auditorías previas antes de introducir nuevas vistas de perfil o diagnóstico.

### 1.1 Archivos dentro del alcance autorizado de implementación
- `assets/js/storage.js` (nuevo módulo vanilla).
- `index.html` (solo para cargar `assets/js/storage.js` con `defer` antes de `assets/js/app.js`).
- `assets/js/app.js` (integración con `window.RoadmapApp.storage`, manejo de errores de almacenamiento, exportación desde memoria, importación transaccional, reinicio seguro y corrección puntual de `.current` en `pathStrip`).
- Pruebas automatizadas en Node con datos sintéticos y almacenamiento aislado (p. ej. en una carpeta de pruebas dedicada acordada en la iteración, sin dependencias externas).
- `CHANGELOG.md` (registro de la iteración una vez implementada y verificada).

### 1.2 Fuera de alcance en 3.1.1 (no implementar todavía)
- UI del asistente de perfil académico (Iteración 3.1.2).
- `assets/js/diagnostic-bank.js` y UI de evaluación de 24 preguntas (Iteración 3.1.3).
- `assets/js/recommender.js` y panel de recomendaciones (Iteraciones 3.1.4 y 3.1.5).
- Cambios en `assets/css/styles.css`, `AGENTS.md`, `GEMINI.md` o en las Agent Skills.
- **Prohibido modificar o reordenar identificadores existentes** (`phases`, `topics`, `criteria`, `projects`, `weeks`, `exercises`, `diagnostics`).

---

## 2. Arquitectura y separación de responsabilidades

- **Carga clásica compatible con `file://`:** `index.html` incluye `<script src="assets/js/storage.js" defer></script>` inmediatamente antes de `<script src="assets/js/app.js" defer></script>`. No usar ES Modules (`type="module"`), frameworks, dependencias externas, `eval()` ni `new Function()`.
- **Namespace clásico:** `assets/js/storage.js` se encapsula en una IIFE y expone su API en `window.RoadmapApp.storage` (y `module.exports` cuando `typeof module !== 'undefined'` para pruebas en Node).
- **Separación de responsabilidades:**
  - `storage.js`: contrato de esquema, creación del estado predeterminado, migración v1→v2, validación estricta de importación, serialización de exportación, lectura y escritura segura contra una interfaz `storage` inyectable (por defecto `localStorage`).
  - `app.js`: mantiene la variable de estado en memoria, coordina las llamadas a `RoadmapApp.storage`, informa al usuario mediante `toast` y renderiza el DOM sin duplicar reglas de migración ni validación.

---

## 3. Contrato de almacenamiento e integridad de identificadores

### 3.1 Clave y esquema canónico v2
- **Clave única:** `miRoadmapProgramacionV1`.
- **Versión de esquema:** `schemaVersion: 2`.
- **Cinco propiedades v1 preservadas intactas en la raíz:**
  - `checks`: mapa de `clave -> boolean`.
  - `quizPassed`: mapa de `faseId -> boolean`.
  - `quizScores`: mapa de `faseId -> number` (entero finito `0..3` o no negativo válido).
  - `diagnosis`: mapa de `indice -> "" | "si" | "medio" | "no"`.
  - `notes`: **`string`** (nunca objeto `{}`).
- **Propiedades nuevas v2 (valores predeterminados vacíos — nunca el perfil ilustrativo):**
  - `profile`:
    - `status`: `"not_started"` (permitidos: `"not_started" | "in_progress" | "completed" | "skipped"`).
    - `updatedAt`: `null` (o string ISO-8601).
    - `declaredLevel`: `null` (permitidos: `null | "scratch" | "basic" | "solid_basic" | "intermediate"`).
    - `languages`: `[]` (arreglo sin duplicados de `{ id, experience }`, con `id ∈ {"python", "javascript", "go", "rust"}` y `experience ∈ {"intro", "basic", "intermediate", "not_sure"}`).
    - `priorityLanguages`: `[]` (arreglo sin duplicados, longitud `0..2`, subconjunto estricto de los IDs en `profile.languages`).
    - `goals`: `[]` (arreglo de strings de lista blanca).
    - `goalsStatus`: `"undecided"` (`"defined" | "undecided"`).
    - `weeklyAvailability`: `null` (lista blanca o `null`).
    - `availabilityStatus`: `"undecided"` (`"defined" | "undecided"`).
    - `sessionMinutes`: `null` (lista blanca numérica o `null`).
  - `competencyAssessment` (nombre único; no usar `assessment`):
    - `bankVersion`: `1`.
    - `status`: `"not_started"` (`"not_started" | "in_progress" | "completed"`).
    - `updatedAt`: `null` (o string ISO-8601).
    - `preferredCodeView`: `"pseudo"` (`"pseudo" | "python" | "javascript"`).
    - `answers`: `{}` — cada entrada `answers[questionId]` admite **únicamente**:
      - `selectedOptionId`: `string | null` (`null` si `isDontKnow === true`; string no vacío si `isDontKnow === false`).
      - `isDontKnow`: `boolean`.
      - `answeredAt`: `string | null` (ISO-8601).
      - No almacenar ni aceptar como datos derivados `isCorrect`, `competencyId`, `tier` ni `cognitiveType`.
    - `skippedCompetencies`: `[]` (arreglo de IDs válidos de competencia sin duplicados).

### 3.2 Invariante de identificadores asociados a posiciones (hallazgo de auditoría)
El progreso existente depende de claves posicionales:
- Temas: `p{phaseId}_t{topicIndex}`
- Criterios: `p{phaseId}_c{criteriaIndex}`
- Proyectos: `p{phaseId}_project`
- Semanas: `w0`..`w11`
- Ejercicios: `e0`..`e25`
- Autoevaluación clásica: `diagnosis["0"]`..`diagnosis["11"]`
- Quizzes: `quizPassed[0..7]`, `quizScores[0..7]`

**Regla obligatoria:** esta iteración **NO autoriza** reordenar, insertar en medio, eliminar ni renombrar elementos en `phases`, `weeks`, `exercises` ni `diagnostics`.

---

## 4. Requisitos funcionales y de seguridad de la Iteración 3.1.1

### 4.1 Migración aditiva e idempotente v1→v2 (`migrateState`)
- Acepta estados v1 (sin `schemaVersion` o `schemaVersion === 1`) y v2 (`schemaVersion === 2`).
- **Preservación exacta:** conserva cada entrada válida de `checks`, `quizPassed`, `quizScores`, `diagnosis` y `notes` (`string`) sin alterar ni borrar datos válidos del usuario.
- **No mutación:** no muta el objeto de entrada; devuelve una estructura nueva y normalizada.
- **Idempotencia:** ejecutar `migrateState(migrateState(input))` produce un resultado equivalente a `migrateState(input)`.

### 4.2 Validación estricta de importaciones y seguridad (hallazgos de auditorías)
Trata todo archivo importado como entrada no confiable:

1. **Validación estricta de JSON y tipos** *(hallazgo: validación insuficiente de JSON)*:
   - Rechazar cualquier payload que no sea un objeto plano (`null`, arrays, primitivos).
   - Validar el tipo exacto de cada contenedor (`checks`, `quizPassed`, `quizScores`, `diagnosis` como objetos planos; `notes` como `string`, nunca objeto ni número; `profile` y `competencyAssessment` como objetos planos si existen en v2).
   - Validar tipos y valores internos con listas blancas (ej. booleanos en `checks`/`quizPassed`, números finitos en `quizScores`, enums válidos en `diagnosis`, `profile` y `competencyAssessment`, `priorityLanguages.length <= 2` y subconjunto de `profile.languages`, y exactamente los 3 campos permitidos en `competencyAssessment.answers`).
2. **Protección contra claves peligrosas** *(hallazgo: contaminación de prototipos / claves peligrosas en objetos importados)*:
   - Inspeccionar claves propias mediante `Object.keys` / `Object.prototype.hasOwnProperty.call`.
   - Rechazar o bloquear explícitamente las claves `__proto__`, `constructor` y `prototype` en la raíz y en todos los objetos anidados (`checks`, `quizPassed`, `quizScores`, `diagnosis`, `profile`, `competencyAssessment`, `answers`).
   - Construir copias limpias sin copiar prototipos heredados ni propiedades no enumerables.
3. **Rechazo de versiones futuras incompatibles:**
   - Aceptar únicamente `schemaVersion === undefined`, `schemaVersion === 1` o `schemaVersion === 2`.
   - Rechazar explícitamente cualquier `schemaVersion > 2` (p. ej. `3`, `99`) o no numérica/inválida, con un mensaje claro al usuario y sin alterar el estado actual.
4. **Renderizado seguro frente a XSS** *(hallazgo: riesgo de renderizado HTML inseguro)*:
   - Cualquier texto proveniente del usuario, del almacenamiento o de un archivo importado (`notes`, mensajes de error/aviso, futuros campos de perfil) debe renderizarse exclusivamente mediante `.value` o `.textContent`, nunca concatenado sin escape dentro de `innerHTML`.
   - Verificar en `app.js` que ningún dato procedente de `state` se inyecte como HTML sin saneamiento.

### 4.3 Protección de datos corruptos recuperables y manejo de errores de lectura/escritura
*(Hallazgo: posible pérdida de progreso ante errores de almacenamiento o datos corruptos)*

1. **Lectura segura (`loadState`):**
   - Encapsular `localStorage.getItem('miRoadmapProgramacionV1')` y `JSON.parse` en `try/catch`.
   - Si no existe valor guardado (`null`), inicializar con `createDefaultState()` y permitir guardado normal.
   - Si el contenido almacenado está **corrupto** (JSON mal formado, tipo incompatible) o pertenece a una **versión futura incompatible** (`schemaVersion > 2`):
     - **NO eliminar ni sobrescribir silenciosamente** la clave `miRoadmapProgramacionV1` en `localStorage`.
     - Cargar en memoria un estado limpio seguro junto con una marca de protección (p. ej. `persistenceBlocked: true` + motivo del problema) para impedir escrituras automáticas accidentales sobre el contenido crudo recuperable.
     - Informar claramente al usuario (mediante `toast` o aviso visible) que los datos guardados no pudieron leerse o pertenecen a una versión más reciente, y que permanecen sin sobrescribir hasta que decida importar un respaldo válido o reiniciar explícitamente.
2. **Escritura segura (`saveState`):**
   - Encapsular `localStorage.setItem` en `try/catch`.
   - Si existe bloqueo de protección por datos corruptos/futuros, no sobrescribir `localStorage` silenciosamente y mantener los cambios solo en memoria avisando al usuario.
   - Ante `QuotaExceededError`, `SecurityError` u otro error de escritura, devolver un resultado estructurado `{ ok: false, reason, error }`, **continuar actualizando la interfaz (`updateProgress()`)**, preservar el estado en memoria y mostrar un aviso claro sugiriendo usar **Exportar**.

### 4.4 Importación transaccional
- El proceso de importación sigue un orden estricto de todo-o-nada:
  1. Leer texto del archivo y parsear con `JSON.parse`.
  2. Validar estructura, versión, claves peligrosas y tipos (`validateImportPayload`).
  3. Migrar/normalizar a v2 en una copia temporal en memoria (`migrateState`).
  4. Intentar persistir la copia normalizada en `localStorage` (o manejar error de almacenamiento sin perder el estado anterior si la escritura falla de forma recuperable).
  5. Solo si la validación y migración fueron exitosas, reemplazar `state` en memoria, levantar cualquier bloqueo previo de datos corruptos (porque el usuario restauró explícitamente un respaldo válido), re-renderizar (`renderAll()`) y confirmar con `toast`.
- Si cualquier paso falla, **el estado previo en memoria y en `localStorage` permanece intacto** y se limpia `input#importFile.value = ''`.

### 4.5 Exportación desde el estado en memoria
- El botón **Exportar** serializa directamente el objeto `state` vivo en memoria (normalizado a esquema v2 con `schemaVersion: 2` y las 5 propiedades v1 en la raíz), sin depender de volver a leer `localStorage`.
- Beneficio: incluso si `localStorage` falló por cuota llena o modo privado, el estudiante puede descargar una copia JSON íntegra de su avance actual.

### 4.6 Reinicio seguro
- Mantiene confirmación explícita previa del estudiante antes de borrar.
- Encapsula `localStorage.removeItem('miRoadmapProgramacionV1')` en `try/catch`.
- Restablece el estado en memoria a `createDefaultState()` (esquema v2 vacío, sin perfil ilustrativo), levanta el bloqueo de persistencia si existía (acción destructiva confirmada explícitamente por el usuario), ejecuta `renderAll()` e informa mediante `toast`.

### 4.7 Corrección puntual de la clase `.current` en `pathStrip`
- En `assets/js/app.js` (línea 157 actual), reemplazar el ternario vacío que impedía activar `.current` por la condición exacta que marca únicamente la primera fase incompleta (`firstIncomplete && firstIncomplete.id === p.id`), aprovechando la regla visual `.path-node.current` ya definida en `assets/css/styles.css`.

---

## 5. Pruebas automatizadas y verificación de regresiones

### 5.1 Pruebas automatizadas (Node, datos sintéticos, almacenamiento aislado)
Ejecutar sin dependencias externas usando un mock aislado de `localStorage` (nunca datos reales del navegador):

1. **Sintaxis:** `node --check assets/js/storage.js` y `node --check assets/js/app.js`.
2. **Migración v1→v2 e idempotencia:**
   - Fixture v1 completo con `checks`, `quizPassed`, `quizScores`, `diagnosis` y `notes` (`string`) → conserva todos los datos exactamente, añade `schemaVersion: 2`, `profile` vacío (`not_started`) y `competencyAssessment` vacío (`not_started`).
   - `migrateState(migrateState(v1))` === `migrateState(v1)` y no muta el objeto original.
3. **Validación de esquema v2:**
   - `priorityLanguages`: acepta `[]`, `["python"]`, `["python", "javascript"]`, `["go", "rust"]`; rechaza > 2 elementos, duplicados, lenguajes no soportados o prioridades ausentes en `profile.languages`.
   - `profile.languages[i].experience`: acepta `intro`, `basic`, `intermediate`, `not_sure`.
   - `competencyAssessment.answers`: acepta únicamente `{ selectedOptionId, isDontKnow, answeredAt }` y rechaza metadatos duplicados (`isCorrect`, `competencyId`, `tier`, `cognitiveType`) o incoherencias (`isDontKnow: true` con `selectedOptionId` no nulo).
   - `notes`: rechaza objetos `{}` u otros tipos no `string`.
4. **Seguridad y resiliencia:**
   - Rechazo/bloqueo de claves peligrosas (`__proto__`, `constructor`, `prototype`) en raíz y mapas anidados (comprobar que `Object.prototype` no resulta contaminado).
   - Rechazo de versiones futuras incompatibles (`schemaVersion: 3`, `schemaVersion: "2"`, `schemaVersion: 0`).
   - Datos corruptos en `localStorage` (`"{rot"`, `"[]"`, `{"schemaVersion":99}`): `loadState` devuelve estado seguro en memoria + marca de protección y **no sobrescribe** el valor crudo almacenado ante un `saveState` posterior.
   - Error de escritura (`QuotaExceededError` / `SecurityError` simulado en mock): `saveState` no lanza excepción no controlada y devuelve error estructurado.
5. **Ciclo transaccional de importación/exportación y reinicio:**
   - Round-trip exportar v2 → importar v2 (identidad de datos).
   - Importar respaldo v1 antiguo → migra a v2 preservando los 5 campos.
   - Importar JSON inválido sobre estado con avance previo → falla de forma controlada y preserva el estado anterior íntegro.
   - Exportar cuando `localStorage` falla → produce JSON válido desde el estado en memoria.
   - Reinicio seguro → limpia almacenamiento (capturando errores) y devuelve estado v2 predeterminado vacío.

### 5.2 Verificación manual en navegador (no sustituida por pruebas unitarias)
- Probar bajo servidor local (`python -m http.server 8000` o Live Server) **y** abriendo `index.html` directamente (`file://`).
- Confirmar consola sin errores JavaScript.
- Verificar visualmente `.path-node.current` en `#pathStrip` en Inicio al avanzar fases.
- Comprobar sin regresiones: las 6 vistas, 8 fases desplegables, quizzes (≥ 2/3), plan de 12 semanas, filtros y búsqueda de 26 ejercicios, 12 preguntas de diagnóstico clásico, bitácora (`notes`), botones **Exportar**, **Importar** y **Reiniciar**.

---

## 6. Definición de terminado para la Iteración 3.1.1

1. Todos los requisitos de las secciones 2, 3 y 4 implementados sin tocar código fuera de alcance ni reordenar identificadores.
2. Suite de pruebas automatizadas en Node ejecutada con éxito sobre datos sintéticos y almacenamiento aislado.
3. Comprobaciones de sintaxis y verificación manual documentadas con honestidad (distinguiendo lo probado de lo pendiente).
4. `CHANGELOG.md` actualizado con el resumen de la Iteración 3.1.1.
5. Auditoría independiente aprobada y autorización expresa del usuario antes de hacer commit.
