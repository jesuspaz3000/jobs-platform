import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

// Límites por IP. Los contadores viven en memoria: con más de una instancia de la API
// habrá que moverlos a Redis (ThrottlerStorage compartido).
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** Límite general para toda la API. */
const DEFAULT_LIMIT = { ttl: MINUTE, limit: 120 };

/** Límites estrictos para rutas sensibles (se aplican con @Throttle({ default: ... })). */
export const AUTH_LIMITS = {
  /** Por IP. El bloqueo por cuenta (5 intentos) está en el servicio de login. */
  login: { ttl: MINUTE, limit: 10 },
  register: { ttl: HOUR, limit: 5 },
  /** Por IP. El máximo de correos por cuenta está en PasswordResetService. */
  forgotPassword: { ttl: 15 * MINUTE, limit: 5 },
  resetPassword: { ttl: MINUTE, limit: 10 },
  changeEmail: { ttl: 15 * MINUTE, limit: 10 },
  /** Pide la contraseña del administrador: evita que se adivine desde una sesión ajena. */
  changeRole: { ttl: 15 * MINUTE, limit: 10 },
} as const;

/** Subida de imágenes por IP (fotos de perfil, trabajos y avisos). */
export const UPLOAD_LIMIT = { ttl: HOUR, limit: 120 } as const;

/** Publicar avisos por IP (además del máximo de avisos abiertos por cuenta). */
export const POST_CREATE_LIMIT = { ttl: HOUR, limit: 20 } as const;

/** Pedir un contacto o marcar "Me interesa", por IP (además del máximo diario por cuenta). */
export const CONTACT_LIMIT = { ttl: HOUR, limit: 60 } as const;

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [DEFAULT_LIMIT],
      errorMessage: 'Demasiadas solicitudes. Intenta nuevamente en unos minutos.',
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class RateLimitModule {}
