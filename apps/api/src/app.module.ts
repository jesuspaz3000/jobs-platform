import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envSchema } from './config/env.schema.js';
import { IdentityModule } from './modules/identity/index.js';
import { LocationsModule } from './modules/locations/index.js';
import { MediaModule } from './modules/media/index.js';
import { NotificationsModule } from './modules/notifications/index.js';
import { PostsModule } from './modules/posts/index.js';
import { ProfilesModule } from './modules/profiles/index.js';
import { TradesModule } from './modules/trades/index.js';
import { WorkersModule } from './modules/workers/index.js';
import { HealthModule } from './shared/health/health.module.js';
import { RateLimitModule } from './shared/http/rate-limit.js';

@Module({
  imports: [
    // Valida las variables de entorno al arrancar (Zod). El .env de la raíz lo carga
    // `nest start --env-file`; envFilePath es el respaldo (tests, drizzle, etc.).
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../../.env',
      validationSchema: envSchema,
    }),
    RateLimitModule,
    HealthModule,
    IdentityModule,
    LocationsModule,
    TradesModule,
    MediaModule,
    ProfilesModule,
    PostsModule,
    NotificationsModule,
    WorkersModule,
  ],
})
export class AppModule {}
