# Migración de Mi Roadmap a Google Antigravity

El mensaje `This client is no longer supported for Gemini Code Assist for individuals` significa que el antiguo cliente Gemini CLI ya no acepta el flujo de inicio de sesión personal que intentaste. No indica un problema con tu contraseña, con el proyecto ni con tu PC.

Google indica continuar en Antigravity. Para cuentas personales, el login de Antigravity contempla cuentas Google Free, Pro y Ultra.

## Qué cambia en este proyecto

1. Conserva `GEMINI.md` en la raíz: Antigravity CLI mantiene compatibilidad con ese contexto.
2. Copia las skills locales desde `.gemini/skills/` a `.agents/skills/`. Esta edición del ZIP ya incluye esa copia.
3. Usa la extensión oficial Google Antigravity en VS Code o instala Antigravity CLI (`agy`).
4. No hace falta eliminar la carpeta del proyecto ni borrar el repositorio de Git.
5. Conserva `.gemini/skills/` como respaldo hasta confirmar que las nuevas skills se detectan.

## Instalador oficial de CLI para Windows (PowerShell)

```powershell
irm https://antigravity.google/cli/install.ps1 | iex
agy --version
agy
```

## Extensión VS Code

En VS Code: `Ctrl+Shift+X` → busca `Google Antigravity` (publicador Google) → Install → pulsa el icono Antigravity → Sign in. La extensión instala el backend local `agy` al primer inicio.

## Hacer una auditoría sin editar

```text
Lee GEMINI.md, PROJECT_CONTEXT.md, GEMINI_PROMPT.md y README.md. Inspecciona el proyecto y comprueba las skills dentro de .agents/skills/. Resume las reglas de trabajo y los nombres de las tres skills. No modifiques ningún archivo.
```

## Documentación oficial

- Inicio rápido: https://antigravity.google/docs/getting-started/
- Autenticación: https://antigravity.google/docs/install/
- Migración desde Gemini CLI: https://antigravity.google/docs/cli/gcli-migration/
- Skills: https://antigravity.google/docs/skills/
- Extensión VS Code: https://antigravity.google/docs/ide/extensions/vscode/
