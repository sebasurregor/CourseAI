# Servidor local: cuentas, tutor con Ollama, biblioteca y SQL

La academia funciona sin servidor: abre `index.html` y tu progreso se guarda en este navegador.
El servidor local añade cuatro funciones opcionales:

| Función | Qué necesitas | Estado por defecto |
| --- | --- | --- |
| Cuentas y guardado en la nube | `npm run db:local` (o Neon) | Lista en local |
| Ejecución de SQL de las lecciones | Nada más | Activa |
| Tutor y revisor con IA | Ollama y un modelo | Desactivado |
| Biblioteca personal en las lecciones | `npm run library:index` | Sin índice |

Todo se configura en un archivo `.env` que **nunca** se publica (está en `.gitignore`). Usa `.env.example` como plantilla.

---

## 1. Preparar el servidor

1. Instala Node.js 22.13 o posterior. Comprueba la versión:

   ```powershell
   node --version
   ```

2. En la carpeta del proyecto, instala las dependencias:

   ```powershell
   npm install
   ```

3. Crea la configuración local (PostgreSQL embebido y un secreto aleatorio):

   ```powershell
   npm run db:local
   ```

   Si ya tenías un `.env`, no se modifica: el comando te muestra las líneas que faltan.

4. Inicia la academia:

   ```powershell
   npm start
   ```

5. Abre <http://localhost:8787>. La consola muestra el estado de cada función:

   ```text
   · Cuentas: activas (correos en la bandeja local .local/outbox)
   · Ejecución de SQL: activa
   · Tutor con IA: desactivado (AI_PROVIDER=ollama para activarlo)
   · Biblioteca personal: sin índice (npm run library:index)
   ```

El servidor solo escucha en este equipo (`HOST=127.0.0.1`). Cambiar ese valor expone la academia a tu red.

---

## 2. Crear una cuenta

1. Abre la sección **Cuenta** del menú. Es una sección propia, separada de Perfil.
2. Pulsa **Crea una** y completa el formulario:
   - Nombre de usuario (3 a 24 caracteres).
   - Correo electrónico.
   - Fecha de nacimiento: solo comprueba que tienes 18 años o más; no se guarda.
   - Contraseña de 12 caracteres o más. Una frase larga es segura y fácil de recordar.
3. En local no se envía ningún correo: el mensaje de verificación se guarda como `.txt` en `.local/outbox`. Ábrelo y copia el enlace en el navegador.
4. Inicia sesión con tu usuario o tu correo. Si este navegador ya tenía progreso, la academia te muestra una **revisión** antes de sincronizar:
   - **Conservar este navegador**: sube tu progreso local a la cuenta.
   - **Conservar mi cuenta**: trae el progreso guardado en la cuenta.
   - **Decidir más tarde**: no cambia nada.

   Nada se sobrescribe sin que lo elijas. Si quieres, pulsa **Exportar copia** antes de decidir.

5. ¿Olvidaste la contraseña? Pulsa **¿Olvidaste tu contraseña?** en el inicio de sesión. El enlace también llega a `.local/outbox`.

Las contraseñas las gestiona [Better Auth](https://www.better-auth.com/): se guardan con hash en el servidor y nunca llegan a `localStorage`, a los registros ni a las respuestas.

### Pendiente de autorización: Neon y correo real

El código está preparado, pero la activación externa queda pendiente hasta que la autorices:

- **Base de datos en Neon**: crea un proyecto y pon su cadena en `.env`:

  ```text
  DATABASE_URL=postgresql://usuario:contraseña@ep-xxxx.neon.tech/neondb?sslmode=require
  ```

  Las tablas se crean solas al iniciar `npm start`.

- **Correo real**: añade un proveedor SMTP (Brevo, Resend o una contraseña de aplicación):

  ```text
  SMTP_URL=smtps://usuario:contraseña@smtp.proveedor.com:465
  MAIL_FROM=Mi Roadmap <no-reply@tu-dominio>
  ```

- **Publicar en internet**: cambia `BETTER_AUTH_URL` a la dirección pública y genera un secreto nuevo. No reutilices el secreto local.

---

## 3. Conectar el tutor con Ollama (paso a paso)

El tutor responde dudas cuando no recuerdas algo de una lección y revisa tus ejercicios sin darte la solución. Todo ocurre en tu equipo: el código y las preguntas no salen a internet.

### Paso 1 · Instalar Ollama

1. Descarga `OllamaSetup.exe` desde <https://ollama.com/download/windows>.
2. Ejecútalo. No necesita permisos de administrador.
3. Ollama queda en segundo plano (icono en la bandeja del sistema). Su API escucha en `http://localhost:11434`.

Comprueba la instalación:

```powershell
ollama --version
```

### Paso 2 · Descargar un modelo

El modelo recomendado es `qwen2.5-coder:7b`, especializado en código. **Ocupa unos 4,7 GB**: descárgalo cuando tengas espacio y buena conexión.

```powershell
ollama pull qwen2.5-coder:7b
```

¿Equipo con poca memoria? Usa una versión más ligera. Responde más rápido, aunque con explicaciones menos precisas:

```powershell
ollama pull qwen2.5-coder:3b
```

Comprueba que el modelo está instalado:

```powershell
ollama list
```

### Paso 3 · Activar el tutor

Abre `.env` y cambia estas líneas:

```text
AI_PROVIDER=ollama
OLLAMA_MODEL=qwen2.5-coder:7b
```

Si descargaste otro modelo, escribe su nombre exacto tal como aparece en `ollama list`.

### Paso 4 · Reiniciar la academia

Detén el servidor con `Ctrl+C` y vuelve a iniciarlo:

```powershell
npm start
```

La consola debe decir: `· Tutor con IA: Ollama en http://127.0.0.1:11434 con el modelo qwen2.5-coder:7b`.

### Paso 5 · Usar el tutor

- **Chat de ayuda**: pulsa **Tutor IA** en cualquier sección y elige un modo:
  - *No me acuerdo*, *Explícamelo*, *Dame una pista*, *Revisa mi idea*, *Entiende un error* o *Pregúntame*.
  - El tutor sabe en qué lección o ejercicio estás. Desmarca **Incluir mi código actual** si no quieres compartir tu borrador.
- **Revisor de tareas**: en el **Laboratorio**, ve al paso **Evaluación** y pulsa **Revisar con IA**. Revisa tu borrador y el resultado de los casos con pistas graduales, sin entregarte la solución.

Recuerda: la IA puede equivocarse. Los casos de prueba siguen siendo la verificación oficial del ejercicio. La conversación no se guarda.

### Si algo falla

El indicador del tutor te dice qué hacer:

| Indicador | Causa | Solución |
| --- | --- | --- |
| Sin servidor | Abriste `index.html` directamente | Ejecuta `npm start` y abre <http://localhost:8787> |
| IA desactivada | `AI_PROVIDER=off` | Pon `AI_PROVIDER=ollama` y reinicia `npm start` |
| Ollama no responde | Ollama está cerrado | Abre la app Ollama o ejecuta `ollama serve`, y pulsa **Comprobar de nuevo** |
| Falta el modelo | El nombre no coincide con `ollama list` | Ejecuta `ollama pull <modelo>` o corrige `OLLAMA_MODEL` |
| Listo · modelo | Todo funciona | — |

Otros ajustes:

- `OLLAMA_TIMEOUT_MS=120000`: tiempo máximo por respuesta. Súbelo si tu equipo es lento.
- `OLLAMA_URL`: cámbialo solo si Ollama corre en otro puerto.
- `AI_ALLOW_REMOTE=false`: el tutor solo responde a peticiones de este equipo. Déjalo así.

---

## 4. Biblioteca personal en las lecciones

Las lecciones incluyen el bloque **Profundiza con tus libros** y la Biblioteca muestra **Tu colección**. Para que el tutor cite páginas reales de tus libros, crea un índice privado:

```powershell
npm run library:index
```

- Lee los PDF y EPUB de `C:\Personal\Books-Collection-main` **en modo de solo lectura**. Para otra carpeta usa `-- --source "<ruta>"` o la variable `LIBRARY_SOURCE`.
- Guarda el índice en `%LOCALAPPDATA%\RoadCode\library.sqlite`, fuera del repositorio. Para otra ruta usa `-- --db "<archivo>"` o `LIBRARY_DB`.
- Para una prueba pequeña: `npm run library:index -- --only "<parte del nombre>"` o `-- --limit 5`.
- Nada de esto se sube a GitHub, a Neon ni a ningún servicio externo. La academia solo muestra resúmenes y referencias (título, capítulo y página), nunca capítulos completos.

Reinicia `npm start` después de crear el índice.

---

## 5. Ejecución de SQL

Las lecciones y ejercicios de SQL se ejecutan en el servidor con SQLite en memoria. Cada ejecución parte de cero, se detiene a los 3 segundos y no puede tocar archivos. Sin servidor, el Laboratorio te pide abrir <http://localhost:8787>.

Para desactivarla: `SQL_RUNNER=false` en `.env`.

---

## 6. Comprobar que todo funciona

```powershell
npm test
```

Las pruebas usan bases de datos temporales y un Ollama simulado: no necesitan cuentas reales ni descargar modelos.
