import { z } from 'zod';

// Variables de entorno que la API necesita. Se validan al arrancar:
// si falta una obligatoria, la app no inicia (falla rápido, no en el primer request).
/** "VARIABLE=" (vacía en el .env) cuenta como no definida. */
const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((v) => v || undefined);

const baseSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  API_PORT: z.coerce.number().int().positive().default(8080),
  API_HOST: z.string().default('127.0.0.1'),
  WEB_ORIGIN: z.url().default('http://localhost:3000'),

  DATABASE_URL: z.string().min(1),

  // Duración de la sesión (días). Se renueva con el uso (sliding expiration).
  SESSION_TTL_DAYS: z.coerce.number().int().positive().default(30),

  // Fotos de avisos y avatares. En desarrollo, disco local (relativo a apps/api).
  // En producción irá un almacenamiento tipo S3/R2 (en disco local se pierden al redesplegar).
  MEDIA_STORAGE_ROOT: z.string().default('../../storage/media'),

  // Correos (recuperar contraseña). Sin SMTP_HOST, en desarrollo se muestran en la consola.
  SMTP_HOST: optionalText,
  SMTP_PORT: z.preprocess((v) => (v === '' ? undefined : v), z.coerce.number().int().positive().default(587)),
  SMTP_USER: optionalText,
  SMTP_PASSWORD: optionalText,
  MAIL_FROM: optionalText,
});

export const envSchema = baseSchema.superRefine((env, ctx) => {
  // Sin SMTP los enlaces saldrían en los logs: en producción es obligatorio. Con SMTP hace falta el remitente.
  if (env.NODE_ENV === 'production' && !env.SMTP_HOST) {
    ctx.addIssue({ code: 'custom', path: ['SMTP_HOST'], message: 'Obligatoria en producción' });
  }
  if (env.SMTP_HOST && !env.MAIL_FROM) {
    ctx.addIssue({ code: 'custom', path: ['MAIL_FROM'], message: 'Obligatoria cuando hay SMTP_HOST' });
  }
});

export type Env = z.infer<typeof envSchema>;
