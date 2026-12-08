/*
 * Configuración del servidor local. Los secretos solo se leen de variables de entorno o de un
 * archivo .env que nunca se publica (ver .env.example). Nada de esto llega al navegador.
 */
import {existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {defaultLibraryPath} from './library.mjs';

export const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

export function loadEnvFile(file = path.join(root, '.env')) {
  if (existsSync(file)) process.loadEnvFile(file);
}

const flag = (value, fallback) => value === undefined || value === '' ? fallback : /^(1|true|si|sí|yes|on)$/i.test(value);
const number = (value, fallback) => Number.isFinite(Number(value)) && value !== '' && value !== undefined ? Number(value) : fallback;

export function loadConfig(env = process.env) {
  const port = number(env.PORT, 8787);
  const host = env.HOST || '127.0.0.1';
  const baseURL = (env.BETTER_AUTH_URL || 'http://localhost:' + port).replace(/\/$/, '');
  const origins = new Set([baseURL, 'http://localhost:' + port, 'http://127.0.0.1:' + port]);
  for (const origin of String(env.TRUSTED_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean)) origins.add(origin);
  const production = env.NODE_ENV === 'production';
  return {
    root, host, port, baseURL, production,
    trustedOrigins: [...origins],
    secret: env.BETTER_AUTH_SECRET || null,
    databaseURL: env.DATABASE_URL || null,
    mail: {
      from: env.MAIL_FROM || 'Mi Roadmap <no-reply@localhost>',
      smtpURL: env.SMTP_URL || null,
      outbox: env.MAIL_OUTBOX || path.join(root, '.local', 'outbox')
    },
    ai: {
      provider: (env.AI_PROVIDER || 'off').toLowerCase(),
      url: (env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, ''),
      model: env.OLLAMA_MODEL || 'qwen2.5-coder:7b',
      timeoutMs: number(env.OLLAMA_TIMEOUT_MS, 120000),
      allowRemote: flag(env.AI_ALLOW_REMOTE, false)
    },
    library: {
      file: env.LIBRARY_DB || defaultLibraryPath()
    },
    sql: {
      enabled: flag(env.SQL_RUNNER, true)
    }
  };
}
