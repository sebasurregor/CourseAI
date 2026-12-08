#!/usr/bin/env node
/* Punto de entrada: npm start. Sirve la academia y la API en http://localhost:8787 (por defecto). */
import http from 'node:http';
import {createApp} from './app.mjs';
import {loadConfig, loadEnvFile} from './config.mjs';

loadEnvFile();
const config = loadConfig();

/* Primero se reserva el puerto y solo después se abre la base de datos: si la academia ya está
   abierta en otra terminal, esta instancia termina sin tocar la carpeta de datos que usa la otra. */
let app = null;
const server = http.createServer((req, res) => {
  if (app) return app.handler(req, res);
  res.writeHead(503, {'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '2'}).end('La academia se está iniciando. Recarga en unos segundos.');
});
server.requestTimeout = 180000;
server.headersTimeout = 20000;

async function stop(code) {
  server.close();
  await app?.close().catch(() => {});
  process.exit(code);
}

// Un puerto ocupado o sin permiso se explica en español en vez de un volcado de Node.
server.on('error', error => {
  const reasons = {
    EADDRINUSE: 'El puerto ' + config.port + ' ya está en uso: probablemente la academia ya está abierta en otra terminal.\n' +
      'Abre http://localhost:' + config.port + ' o cierra la otra terminal con Ctrl+C. También puedes elegir otro puerto con PORT en el archivo .env.',
    EACCES: 'No hay permiso para usar el puerto ' + config.port + '. Elige otro puerto con PORT en el archivo .env.'
  };
  console.error(reasons[error.code] || 'No se pudo iniciar el servidor: ' + error.message);
  stop(1);
});

server.listen(config.port, config.host, async () => {
  try {
    app = await createApp(config);
  } catch (error) {
    console.error('No se pudo iniciar la academia: ' + error.message);
    await stop(1);
    return;
  }
  const local = 'http://localhost:' + config.port;
  console.log('Mi Roadmap de Programación está en ' + local);
  console.log('· Cuentas: ' + (app.auth ? 'activas (' + (app.mailer.mode === 'smtp' ? 'correo por SMTP' : 'correos en la bandeja local .local/outbox') + ')' : 'desactivadas'));
  console.log('· Ejecución de SQL: ' + (config.sql.enabled ? 'activa' : 'desactivada'));
  console.log('· Tutor con IA: ' + (app.ai.enabled ? 'Ollama en ' + config.ai.url + ' con el modelo ' + config.ai.model : 'desactivado (AI_PROVIDER=ollama para activarlo)'));
  console.log('· Biblioteca personal: ' + (app.library ? 'índice privado disponible' : 'sin índice (npm run library:index)'));
  for (const note of app.notes) console.log('  Nota: ' + note);
  if (config.host !== '127.0.0.1' && config.host !== 'localhost') console.log('  Aviso: el servidor escucha en ' + config.host + '; otras máquinas de tu red podrían acceder.');
});

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stop(0));
