# Skills y recursos recomendados para desarrollar Mi Roadmap

**Importante:** “Agent Skills” no son cursos ni plugins mágicos. Son carpetas con instrucciones (`SKILL.md`) que un agente de programación puede activar para seguir un procedimiento especializado. Este proyecto sigue el estándar abierto de Agent Skills y está configurado principalmente para **Google Antigravity**.

## 1. Entorno principal: Google Antigravity y ubicación de skills

- **Google Antigravity (entorno principal — extensión de VS Code o CLI `agy`):**
  - Lee automáticamente las instrucciones persistentes de `GEMINI.md` en la raíz del proyecto.
  - Descubre las Agent Skills locales del workspace desde **`.agents/skills/`** (ruta principal).
  - En Antigravity CLI (`agy`), si modificas o agregas una skill durante una sesión, ejecuta `/skills reload` o inicia una conversación nueva.
  - Para configuración e inicio de sesión en Windows con cuenta Google personal, consulta `CONFIGURACION_WINDOWS.md` y `MIGRACION_ANTIGRAVITY.md`.
- **Skills principales vs. copias legacy en este repositorio:**
  - **Principales (`.agents/skills/`):** ubicación activa usada por Google Antigravity:
    - `.agents/skills/roadmap-maintainer/SKILL.md`
    - `.agents/skills/learning-experience-designer/SKILL.md`
    - `.agents/skills/frontend-quality-review/SKILL.md`
  - **Copias legacy (`.gemini/skills/`):** copia de respaldo conservada por compatibilidad con herramientas antiguas basadas en Gemini CLI (`.gemini/skills/roadmap-maintainer/SKILL.md`, `.gemini/skills/learning-experience-designer/SKILL.md` y `.gemini/skills/frontend-quality-review/SKILL.md`). No la uses como fuente principal en Antigravity.
- **Gemini CLI (legacy para cuentas personales):** el antiguo flujo de inicio de sesión personal de Gemini CLI puede devolver `UNSUPPORTED_CLIENT`; para cuentas personales utiliza Google Antigravity.
- **Gemini en navegador / app de chat (alternativa sin agente local):** normalmente no carga carpetas `SKILL.md` automáticamente. Si trabajas allí, adjunta los archivos relevantes y pega `docs/prompts/00_PROMPT_MAESTRO.md` como contexto.

Documentación oficial de Google Antigravity:
- Inicio rápido: https://antigravity.google/docs/getting-started/
- Skills en Antigravity: https://antigravity.google/docs/skills/
- Migración desde Gemini CLI: https://antigravity.google/docs/cli/gcli-migration/
- Extensión de VS Code: https://antigravity.google/docs/ide/extensions/vscode/

Referencias complementarias del estándar Agent Skills (Gemini CLI):
- Agent Skills: https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/skills.md
- Crear Agent Skills: https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/creating-skills.md
- Buenas prácticas: https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/skills-best-practices.md

## 2. Skills externos que vale la pena evaluar

Instala solo las que correspondan a una tarea. Revisa `SKILL.md`, el repositorio y los permisos antes de aprobar una skill: una skill puede incluir instrucciones y scripts que accedan a archivos o ejecuten comandos.

> **Requisitos y verificación:** aunque la aplicación principal no requiere Node.js, los comandos `npx skills add ...` de esta sección sí requieren tener **Node.js y npm** instalados. Después de ejecutar cualquiera de ellos, verifica en qué carpeta se instaló la skill (para Google Antigravity debe quedar en `.agents/skills/`) y revisa sus archivos antes de utilizarla.

### A. Frontend Design — Vercel Open Agents

Para diseñar interfaces web con personalidad visual, buen orden y componentes funcionales sin caer en diseños genéricos.

Repositorio/instalación:
```bash
npx skills add https://github.com/vercel-labs/open-agents --skill frontend-design
```
Página: https://www.skills.sh/vercel-labs/open-agents/frontend-design

### B. Web Design Guidelines — Vercel

Para revisar jerarquía visual, patrones de interfaz, formularios, estados, responsive y criterios de accesibilidad.

```bash
npx skills add https://github.com/vercel-labs/agent-skills --skill web-design-guidelines
```
Página: https://www.skills.sh/vercel-labs/agent-skills/web-design-guidelines

### C. Accessibility — Addy Osmani

Auditoría de accesibilidad con referencia a WCAG 2.2: teclado, foco, contraste, etiquetas, formularios y uso de tecnologías de asistencia.

```bash
npx skills add https://github.com/addyosmani/web-quality-skills --skill accessibility
```
Página: https://www.skills.sh/addyosmani/web-quality-skills/accessibility

### D. Frontend Testing — vesviet (opcional/avanzado)

Skill de pruebas frontend y Playwright. Es más avanzada y su repositorio es pequeño; úsala para inspirarte y verifica cuidadosamente sus instrucciones antes de instalarla. No la necesitas para empezar.

```bash
npx skills add https://github.com/vesviet/agent-skills --skill frontend-testing
```
Página: https://www.skills.sh/vesviet/agent-skills/frontend-testing

### E. Crear skills propias para el proyecto

Si necesitas automatizar procedimientos repetitivos de este proyecto en Google Antigravity, puedes crear nuevas skills locales dentro de `.agents/skills/<nombre-de-la-skill>/SKILL.md` siguiendo la documentación oficial de Antigravity (https://antigravity.google/docs/skills/). Si mantienes `.gemini/skills/` como respaldo legacy, recuerda reflejar ahí los cambios solo si todavía necesitas compatibilidad con herramientas anteriores.

## 3. Recursos técnicos oficiales

| Recurso | Para qué sirve | Enlace |
|---|---|---|
| web.dev Learn | Cursos de responsive design, accesibilidad, formularios, PWA y testing | https://web.dev/learn/ |
| MDN Web Storage | Comprender `localStorage` y `sessionStorage` | https://developer.mozilla.org/es/docs/Web/API/Web_Storage_API |
| MDN IndexedDB | Almacenamiento local de datos estructurados más grandes | https://developer.mozilla.org/es/docs/Web/API/IndexedDB_API |
| CodeMirror 6 | Editor de código embebido en el navegador | https://codemirror.net/docs/guide/ |
| Chart.js | Gráficos de progreso y estadísticas | https://www.chartjs.org/docs/latest/getting-started/ |
| Playwright | Pruebas de flujos reales en el navegador | https://playwright.dev/docs/intro |
| Google AI Studio Build | Construir apps con Gemini API y secretos del lado servidor | https://ai.google.dev/gemini-api/docs/aistudio-build-mode |

## 4. Orden de aprendizaje para ti

No estudies todas estas herramientas a la vez. Este orden acompaña los módulos del roadmap:

1. HTML, CSS y JavaScript: entender y mejorar la app actual.
2. Accesibilidad y UX: usar web.dev Learn y las skills de accesibilidad/diseño.
3. `localStorage` e IndexedDB: aprender a proteger los datos del estudiante.
4. CodeMirror: añadir un editor cuando ya entiendas módulos y dependencias.
5. Chart.js: visualizar métricas cuando tengas datos reales.
6. Playwright: automatizar pruebas cuando los flujos principales estén estables.
7. Gemini API: conectar el tutor solo después de entender backend, secretos y límites de uso.

## 5. Reglas de seguridad para skills

- Lee quién mantiene el repositorio y qué archivos instala.
- No ejecutes scripts sin entender qué hacen.
- No utilices opciones, banderas ni modos que omitan confirmaciones o controles de seguridad.
- Evita skills que exijan permisos amplios que no sean necesarios.
- Instala primero en el ámbito del proyecto cuando la herramienta lo permita.
- Elimina una skill si ya no la necesitas.
- Nunca pegues claves API, contraseñas o datos privados en una skill, prompt o repositorio.
