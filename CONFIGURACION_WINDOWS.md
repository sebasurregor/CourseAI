# Configuración en Windows — Mi Roadmap + Google Antigravity

Esta guía reemplaza las instrucciones antiguas de Gemini CLI para cuentas personales. El inicio de sesión personal del antiguo Gemini CLI puede responder `UNSUPPORTED_CLIENT`; para continuar con una cuenta Google personal (Free, Pro o Ultra), utiliza Google Antigravity.

## Ruta recomendada: extensión oficial de VS Code

1. Abre Visual Studio Code (versión 1.90 o posterior).
2. Pulsa `Ctrl + Shift + X` para abrir Extensiones.
3. Busca **Google Antigravity** y comprueba que el publicador sea **Google**.
4. Pulsa **Install**.
5. Abre la carpeta raíz de este proyecto: la que contiene `index.html`, `GEMINI.md`, `assets/` y `docs/`.
6. Pulsa el icono de Antigravity en la barra lateral de actividad.
7. Pulsa **Sign in** e inicia sesión con la cuenta Google personal que tiene tu plan. Completa la autorización en el navegador.
8. Cuando el agente pregunte si confías en el workspace, verifica que la ruta corresponda a esta carpeta antes de autorizarla.

La extensión oficial instala el backend local `agy` en el primer inicio. Esta es la opción más sencilla si quieres permanecer dentro de VS Code.

Documentación: https://antigravity.google/docs/ide/extensions/vscode/

## Alternativa: instalar Antigravity CLI (`agy`)

Abre PowerShell normal (no hace falta ejecutarlo como administrador) y ejecuta el instalador oficial:

```powershell
irm https://antigravity.google/cli/install.ps1 | iex
```

Cierra y vuelve a abrir PowerShell. Comprueba:

```powershell
agy --version
```

Entra en la carpeta raíz del proyecto y ejecuta:

```powershell
agy
```

La primera vez, sigue la configuración interactiva, selecciona el inicio de sesión personal de Google y autoriza el workspace únicamente después de verificar su ruta.

Documentación: https://antigravity.google/docs/getting-started/

## Skills y contexto del proyecto

- `GEMINI.md` está en la raíz del proyecto. Antigravity CLI mantiene compatibilidad con este archivo de contexto.
- Las skills locales de Antigravity deben estar en `.agents/skills/`.
- Este ZIP ya incluye las tres skills copiadas a `.agents/skills/`.
- La antigua carpeta `.gemini/skills/` se conserva como respaldo; no la borres hasta comprobar que las skills nuevas se detectan.

Estructura esperada:

```text
Mi_Roadmap_Gemini_Ready/
├── GEMINI.md
├── .agents/
│   └── skills/
│       ├── roadmap-maintainer/SKILL.md
│       ├── learning-experience-designer/SKILL.md
│       └── frontend-quality-review/SKILL.md
├── .gemini/skills/          # respaldo legacy
├── index.html
├── assets/
└── docs/
```

Antigravity CLI carga skills de workspace desde `.agents/skills/`. Las skills pertinentes se detectan automáticamente; también puedes invocar una skill con `/<nombre-de-skill>` cuando la interfaz lo permita. En CLI, después de añadir o cambiar skills durante una sesión, ejecuta `/skills reload` o inicia una conversación nueva.

Documentación: https://antigravity.google/docs/skills/

## Verificación inicial (sin modificar código)

Pide al agente:

> Lee `GEMINI.md`, `PROJECT_CONTEXT.md`, `GEMINI_PROMPT.md` y `README.md`. Inspecciona la estructura del proyecto. Identifica las skills en `.agents/skills/` y resume las reglas que debes seguir. No modifiques ningún archivo ni ejecutes comandos de instalación todavía. Indica qué has podido leer y qué no.

Confirma que nombre las tres skills:
- `roadmap-maintainer`
- `learning-experience-designer`
- `frontend-quality-review`

## Git: crear un punto de recuperación

Desde la terminal en la raíz del proyecto:

```powershell
git status
git add .
git commit -m "chore: baseline antes de migrar a Antigravity"
```

Si Git indica que no existe un repositorio, ejecuta primero `git init`. Si no tienes configurado nombre/correo de Git, hazlo con `git config --global user.name "Tu nombre"` y `git config --global user.email "tu-correo@example.com"` usando tu propia información.

## Abrir la aplicación

Instala Live Server en VS Code, abre `index.html`, clic derecho y selecciona **Open with Live Server**. Alternativamente, desde PowerShell en la raíz:

```powershell
python -m http.server 8000
```

Abre `http://localhost:8000`.

## Seguridad y datos

- No actives modos que omitan todas las confirmaciones o permisos.
- Revisa los diffs antes de aceptar cambios.
- Haz una copia/exportación del progreso desde la app antes de alterar la persistencia.
- No pongas claves API ni secretos en HTML, CSS, JS, repositorios o prompts.
- No borres `.gemini/skills/` hasta comprobar que Antigravity reconoce `.agents/skills/`.
- El antiguo comando `gemini` y el antiguo flujo `/ide install` no son el camino recomendado para iniciar sesión personal. Usa Antigravity.

## Limitaciones actuales

- La app es HTML/CSS/JavaScript estático.
- El avance se almacena en `localStorage`; no hay sincronización entre dispositivos.
- No existe todavía un tutor conectado a Gemini. Para añadirlo, diseña un backend y guarda la clave API en el servidor, nunca en el navegador.
