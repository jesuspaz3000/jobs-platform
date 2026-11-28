import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { DatabaseModule } from '../../shared/database/database.module.js';
import { AuthController } from './auth/auth.controller.js';
import { AuthService } from './auth/auth.service.js';
import { PasswordService } from './auth/password.service.js';
import { RolesGuard } from './auth/roles.guard.js';
import { SessionGuard } from './auth/session.guard.js';
import { SessionsService } from './auth/sessions.service.js';
import { IdentityRepository } from './identity.repository.js';

@Module({
  imports: [DatabaseModule],
  controllers: [AuthController],
  providers: [
    IdentityRepository,
    PasswordService,
    SessionsService,
    AuthService,
    // Guards globales, en este orden: 1) sesión (toda la API exige sesión salvo @Public()),
    // 2) rol (@Roles('ADMIN')). El límite por IP (ThrottlerGuard) corre antes, en RateLimitModule.
    { provide: APP_GUARD, useClass: SessionGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [SessionsService, IdentityRepository, PasswordService],
})
export class IdentityModule {}
