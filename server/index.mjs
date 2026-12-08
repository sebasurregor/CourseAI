#!/usr/bin/env node
/* Punto de entrada: npm start. Sirve la academia y la API en http://localhost:8787 (por defecto). */
import http from 'node:http';
import {createApp} from './app.mjs';
import {loadConfig, loadEnvFile} from './config.mjs';

loadEnvFile();
const config = loadConfig();
const app = await createApp(config);
const server = http.createServer(app.handler);
server.requestTimeout = 180000;
server.headersTimeout = 20000;

server.listen(config.port, config.host, () => {
  const local = 'http://localhost:' + config.port;
  console.log('Mi Roadmap de Programación está en ' + local);
  console.log('· Cuentas: ' + (app.auth ? 'activas (' + (app.mailer.mode === 'smtp' ? 'correo por SMTP' : 'correos en la bandeja local .local/outbox') + ')' : 'desactivadas'));
  console.log('· Ejecución de SQL: ' + (config.sql.enabled ? 'activa' : 'desactivada'));
  console.log('· Tutor con IA: ' + (app.ai.enabled ? 'Ollama en ' + config.ai.url + ' con el modelo ' + config.ai.model : 'desactivado (AI_PROVIDER=ollama para activarlo)'));
  console.log('· Biblioteca personal: ' + (app.library ? 'índice privado disponible' : 'sin índice (npm run library:index)'));
  for (const note of app.notes) console.log('  Nota: ' + note);
  if (config.host !== '127.0.0.1' && config.host !== 'localhost') console.log('  Aviso: el servidor escucha en ' + config.host + '; otras máquinas de tu red podrían acceder.');
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close();
    app.close().finally(() => process.exit(0));
  });
}
