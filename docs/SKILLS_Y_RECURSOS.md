# Skills y recursos recomendados para desarrollar Mi Roadmap

**Importante:** “Agent Skills” no son cursos ni plugins mágicos. Son carpetas con instrucciones (`SKILL.md`) que un agente de programación puede activar para seguir un procedimiento especializado. La documentación oficial de Gemini CLI describe este formato basado en el estándar abierto Agent Skills. La compatibilidad depende de la herramienta concreta que estés usando.

## 1. Primero aclara dónde usas Gemini

- **Gemini en navegador / app de chat:** normalmente no se instalan carpetas `SKILL.md` como extensiones dentro del chat. Puedes subir el ZIP del proyecto, adjuntar el `SKILLS_Y_RECURSOS.md` y pegar el Prompt Maestro como instrucciones de trabajo.
- **Gemini CLI:** admite Agent Skills en `.gemini/skills/` y también el alias interoperable `.agents/skills/`. Se pueden listar con `/skills list` y añadir con `gemini skills install ...` según la documentación oficial.
- **Antigravity u otro editor con agente:** revisa su documentación actual y la ruta que admite. No asumas que una extensión de Gemini CLI se instala igual en todos los productos.

Documentación oficial:
- Gemini CLI — Agent Skills: https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/skills.md
- Gestionar Agent Skills: https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/using-agent-skills.md
- Crear Agent Skills: https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/creating-skills.md
- Buenas prácticas: https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/skills-best-practices.md

## 2. Skills externos que vale la pena evaluar

Instala solo las que correspondan a una tarea. Revisa `SKILL.md`, el repositorio y los permisos antes de aprobar una skill: una skill puede incluir instrucciones y scripts que accedan a archivos o ejecuten comandos.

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

### E. Skill Creator — integrado en Gemini CLI

Si usas Gemini CLI, pídele crear una skill propia para tareas repetitivas del proyecto. La documentación de Gemini CLI explica que el creador genera una carpeta con `SKILL.md` y recursos asociados.

Documentación: https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/creating-skills.md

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
- No uses `--consent` para saltarte revisiones de seguridad.
- Evita skills que exijan permisos amplios que no sean necesarios.
- Instala primero en el ámbito del proyecto cuando la herramienta lo permita.
- Elimina una skill si ya no la necesitas.
- Nunca pegues claves API, contraseñas o datos privados en una skill, prompt o repositorio.
