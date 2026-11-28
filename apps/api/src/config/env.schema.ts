import { z } from 'zod';

// Variables de entorno que la API necesita. Se validan al arrancar:
// si falta una obligatoria, la app no inicia (falla rápido, no en el primer request).
export const envSchema = z.object({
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
});

export type Env = z.infer<typeof envSchema>;
