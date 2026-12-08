#!/usr/bin/env node
/*
 * Prepara la base de datos de desarrollo sin instalar PostgreSQL ni Docker.
 * Usa PGlite (PostgreSQL compilado a WebAssembly) embebido en el servidor: los datos quedan en
 * .local/pglite, carpeta ignorada por Git. Para Neon u otro PostgreSQL basta con cambiar
 * DATABASE_URL en .env (ver docs/CUENTAS_Y_OLLAMA.md).
 *
 * Si no existe .env, lo crea desde .env.example con DATABASE_URL=pglite:.local/pglite y un
 * secreto nuevo. Si ya existe, no lo modifica: solo indica las líneas que faltan.
 */
import {randomBytes} from 'node:crypto';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const envFile = path.join(root, '.env');
const localURL = 'pglite:.local/pglite';

if (!existsSync(envFile)) {
  const template = readFileSync(path.join(root, '.env.example'), 'utf8');
  const content = template
    .replace(/^DATABASE_URL=.*$/m, 'DATABASE_URL=' + localURL)
    .replace(/^BETTER_AUTH_SECRET=.*$/m, 'BETTER_AUTH_SECRET=' + randomBytes(32).toString('base64url'));
  writeFileSync(envFile, content, {mode: 0o600});
  console.log('Se creó .env con PostgreSQL embebido (' + localURL + ') y un secreto nuevo.');
  console.log('.env está en .gitignore: no se publica. Inicia la academia con: npm start');
} else {
  const current = readFileSync(envFile, 'utf8');
  const missing = [];
  if (!/^DATABASE_URL=\S+/m.test(current)) missing.push('DATABASE_URL=' + localURL);
  if (!/^BETTER_AUTH_SECRET=\S{32,}/m.test(current)) missing.push('BETTER_AUTH_SECRET=' + randomBytes(32).toString('base64url'));
  if (missing.length) {
    console.log('Tu .env ya existe y no se ha modificado. Añade estas líneas (el secreto es nuevo y aleatorio):');
    for (const line of missing) console.log('  ' + line);
  } else {
    console.log('.env ya tiene DATABASE_URL y BETTER_AUTH_SECRET. Inicia la academia con: npm start');
  }
}
