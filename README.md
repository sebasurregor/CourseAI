# Mi Roadmap de Programación — Proyecto editable

> **Inicio de sesión actualizado:** para cuentas Google personales utiliza Google Antigravity, no el antiguo inicio de sesión personal de Gemini CLI. Consulta primero `MIGRACION_ANTIGRAVITY.md` o `CONFIGURACION_WINDOWS.md`.


Aplicación web estática en español para organizar el aprendizaje de programación. Incluye roadmap por fases, diagnóstico, preguntas de comprobación, plan semanal, ejercicios, biblioteca de recursos y seguimiento del progreso.

## 1. Estructura

```text
roadmap_programacion_proyecto/
├── index.html                       # Estructura y contenido de la interfaz
├── assets/
│   ├── css/
│   │   └── styles.css               # Diseño visual y responsive
│   └── js/
│       └── app.js                   # Datos, navegación, preguntas y progreso
├── backup/
│   └── roadmap_original_autonomo.html # Copia independiente de la versión inicial
├── .agents/skills/                 # Skills para Google Antigravity
├── GEMINI.md                       # Contexto compatible con Antigravity CLI
├── MIGRACION_ANTIGRAVITY.md
├── CONFIGURACION_WINDOWS.md
├── README.md
├── PROJECT_CONTEXT.md
├── GEMINI_PROMPT.md
└── CHANGELOG.md
```

## 2. Cómo ejecutarlo

No necesita Node.js, compilación, base de datos ni instalación de dependencias.

**Opción recomendada: Visual Studio Code + Live Server**

1. Descomprime el ZIP.
2. Abre la carpeta `roadmap_programacion_proyecto` en Visual Studio Code.
3. Instala la extensión **Live Server** si todavía no la tienes.
4. Haz clic derecho en `index.html` y selecciona **Open with Live Server**.
5. Se abrirá una dirección local, normalmente `http://127.0.0.1:5500`.

**Alternativa con Python**

Desde una terminal situada dentro de la carpeta del proyecto ejecuta:

```bash
python -m http.server 8000
```

Después abre `http://localhost:8000` en tu navegador.

También puedes abrir `index.html` directamente con Chrome o Edge. Sin embargo, para que el almacenamiento del navegador sea más consistente, es preferible utilizar Live Server o un servidor local.

## 3. Dónde modificar cada cosa

- Cambiar colores, espaciados, tarjetas y diseño adaptable: `assets/css/styles.css`.
- Cambiar fases, temas, criterios, preguntas, ejercicios, libros, cursos y enlaces: `assets/js/app.js`.
- Cambiar la estructura de la página, menús o contenedores: `index.html`.
- Consultar la versión autónoma original: `backup/roadmap_original_autonomo.html`.

En `app.js`, busca las constantes y arreglos principales como `phases`, `weeks`, `exercises`, `books`, `platforms`, `skillshare`, `languages` y `specializations`.

## 4. Cómo se guarda el avance

El proyecto utiliza `localStorage` del navegador con la clave:

```text
miRoadmapProgramacionV1
```

El avance se guarda en el navegador y perfil donde se utiliza. No se sincroniza automáticamente entre equipos ni entre navegadores. Usa los botones **Exportar** e **Importar** de la aplicación para crear y restaurar una copia JSON de tu progreso.

Antes de realizar cambios grandes en la lógica de guardado, conserva una copia del JSON exportado y mantén compatibilidad con los campos existentes (`checks`, `quizPassed`, `quizScores`, `diagnosis` y `notes`). Si cambias el esquema, implementa una migración para no perder el progreso anterior.

## 5. Recomendaciones para mejorar el proyecto

1. Haz una copia de seguridad antes de cada cambio importante.
2. Cambia una funcionalidad a la vez y prueba el resultado en el navegador.
3. Mantén la aplicación funcional sin conexión, salvo los enlaces externos a recursos.
4. No pongas contraseñas, claves privadas ni tokens en HTML o JavaScript del navegador.
5. Valida siempre las importaciones JSON y no ejecutes código recibido en archivos de progreso.
6. Si quieres que el progreso se sincronice entre equipos, será necesario diseñar más adelante un backend y autenticación; `localStorage` por sí solo no lo permite.

## 6. Comprobaciones realizadas en esta entrega

- Se separaron los bloques CSS y JavaScript del HTML en archivos independientes.
- Se comprobó la sintaxis de JavaScript con `node --check`.
- No se requiere instalar paquetes para ejecutar la versión actual.

