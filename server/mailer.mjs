/*
 * Correos de la cuenta. Sin SMTP configurado, cada mensaje se guarda como archivo de texto en
 * una bandeja local (.local/outbox, ignorada por Git) para abrir el enlace durante el desarrollo.
 * Los mensajes contienen enlaces de un solo uso, nunca contraseñas. El registro solo menciona
 * el tipo de correo, no el enlace ni el destinatario completo.
 */
import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import nodemailer from 'nodemailer';

const masked = email => {
  const [user, domain] = String(email).split('@');
  return (user || '').slice(0, 2) + '…@' + (domain || '');
};

export function createMailer(config, {log = console.log} = {}) {
  const transport = config.smtpURL ? nodemailer.createTransport(config.smtpURL) : null;
  const sent = [];
  async function send({to, subject, text, kind}) {
    const message = {from: config.from, to, subject, text};
    if (transport) {
      await transport.sendMail(message);
      log('Correo de ' + kind + ' enviado a ' + masked(to) + '.');
      return;
    }
    await mkdir(config.outbox, {recursive: true});
    const name = new Date().toISOString().replace(/[:.]/g, '-') + '-' + kind + '.txt';
    await writeFile(path.join(config.outbox, name), 'Para: ' + to + '\nAsunto: ' + subject + '\n\n' + text + '\n', {mode: 0o600});
    sent.push({to, subject, text, kind});
    if (sent.length > 50) sent.shift();
    log('Correo de ' + kind + ' guardado en la bandeja local: ' + path.join(config.outbox, name));
  }
  return {
    mode: transport ? 'smtp' : 'local',
    sent,
    verification(user, url) {
      return send({
        to: user.email, kind: 'verificación', subject: 'Confirma tu correo · Mi Roadmap de Programación',
        text: 'Hola, ' + (user.username || user.name || '') + ':\n\nPara activar tu cuenta, abre este enlace:\n' + url +
          '\n\nEl enlace caduca en una hora. Si no creaste esta cuenta, ignora este mensaje.'
      });
    },
    existingAccount(user, url) {
      return send({
        to: user.email, kind: 'aviso', subject: 'Intento de registro con tu correo · Mi Roadmap de Programación',
        text: 'Hola, ' + (user.username || user.name || '') + ':\n\nAlguien intentó crear una cuenta nueva con este correo, pero ya tienes una.' +
          '\n\nSi fuiste tú, inicia sesión o recupera tu contraseña aquí:\n' + url + '\n\nSi no fuiste tú, ignora este mensaje: tu cuenta no ha cambiado.'
      });
    },
    passwordReset(user, url) {
      return send({
        to: user.email, kind: 'recuperación', subject: 'Restablece tu contraseña · Mi Roadmap de Programación',
        text: 'Hola, ' + (user.username || user.name || '') + ':\n\nPara elegir una contraseña nueva, abre este enlace:\n' + url +
          '\n\nCaduca en una hora y solo funciona una vez. Si no lo pediste, ignora este mensaje: tu contraseña no cambia.'
      });
    }
  };
}
