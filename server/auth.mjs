/*
 * Autenticación administrada con Better Auth sobre PostgreSQL (local o Neon).
 * - Contraseñas: las cifra Better Auth (scrypt). Este código nunca las guarda ni las registra.
 * - Correo verificado obligatorio antes de iniciar sesión; enlaces de un solo uso.
 * - Mayoría de edad comprobada en el servidor. La fecha de nacimiento no se guarda.
 */
import {createRequire} from 'node:module';
import {betterAuth} from 'better-auth';
import {APIError, createAuthMiddleware} from 'better-auth/api';
import {getMigrations} from 'better-auth/db/migration';
import {username} from 'better-auth/plugins';

const require = createRequire(import.meta.url);
const rules = require('../assets/js/account-rules.js');

export const CLIENT_IP_HEADER = 'x-roadcode-client-ip';

export function authOptions({pool, config, mailer, now = () => new Date()}) {
  return {
    appName: 'Mi Roadmap de Programación',
    baseURL: config.baseURL,
    basePath: '/api/auth',
    secret: config.secret,
    database: pool,
    trustedOrigins: config.trustedOrigins,
    telemetry: {enabled: false},
    // Solo avisos y errores: el nivel informativo escribiría correos en el registro.
    logger: {level: 'warn'},
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      autoSignIn: false,
      minPasswordLength: rules.MIN_PASSWORD,
      maxPasswordLength: rules.MAX_PASSWORD,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 3600,
      // Un correo repetido responde igual que uno nuevo (no revela qué cuentas existen) y avisa a su dueño.
      onExistingUserSignUp: async ({user}) => {
        void mailer.existingAccount(user, config.baseURL + '/?cuenta=entrar').catch(() => console.error('No se pudo enviar el aviso de registro repetido.'));
      },
      sendResetPassword: async ({user, url}) => {
        void mailer.passwordReset(user, url).catch(() => console.error('No se pudo enviar el correo de recuperación.'));
      }
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: 3600,
      sendVerificationEmail: async ({user, url}) => {
        void mailer.verification(user, url).catch(() => console.error('No se pudo enviar el correo de verificación.'));
      }
    },
    session: {
      expiresIn: 60 * 60 * 24 * 14,
      updateAge: 60 * 60 * 24
    },
    plugins: [
      username({
        minUsernameLength: 3,
        maxUsernameLength: 24,
        usernameValidator: value => !rules.username(value)
      })
    ],
    rateLimit: {
      enabled: true,
      window: 60,
      max: 60,
      customRules: {
        '/sign-in/*': {window: 60, max: 8},
        '/sign-up/email': {window: 600, max: 6},
        '/request-password-reset': {window: 600, max: 4},
        '/send-verification-email': {window: 600, max: 4}
      }
    },
    advanced: {
      ipAddress: {ipAddressHeaders: [CLIENT_IP_HEADER]}
    },
    hooks: {
      before: createAuthMiddleware(async ctx => {
        if (ctx.path !== '/sign-up/email') return;
        const body = ctx.body || {};
        const errors = rules.validateSignup({
          username: body.username, email: body.email, birthdate: body.birthdate, password: body.password
        }, now());
        if (Object.keys(errors).length) {
          throw new APIError('BAD_REQUEST', {message: Object.values(errors)[0], code: 'INVALID_SIGNUP', fields: errors});
        }
        if (body.name !== body.username) {
          throw new APIError('BAD_REQUEST', {message: 'El nombre visible debe coincidir con el usuario.', code: 'INVALID_SIGNUP'});
        }
        // La edad ya está comprobada: la fecha de nacimiento no se almacena.
        delete body.birthdate;
      })
    }
  };
}

export async function createAuth(dependencies) {
  const options = authOptions(dependencies);
  const {runMigrations} = await getMigrations(options);
  await runMigrations();
  return betterAuth(options);
}
