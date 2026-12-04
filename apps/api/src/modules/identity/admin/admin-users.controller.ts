import { Body, Controller, Get, Header, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AdminCreateUserInput,
  adminCreateUserSchema,
  type AdminCreateUserResponse,
  type AdminUserListQuery,
  adminUserListQuerySchema,
  type AdminUserListResponse,
  type AdminUserRoleInput,
  adminUserRoleSchema,
  type AdminUserStatusInput,
  adminUserStatusSchema,
  type PasswordLinkResponse,
  userIdSchema,
} from '@jobs/contracts';
import { Throttle } from '@nestjs/throttler';
import { CurrentAuth } from '../../../shared/http/current-auth.decorator.js';
import { AUTH_LIMITS } from '../../../shared/http/rate-limit.js';
import type { AuthContext } from '../../../shared/http/request-context.js';
import { Roles } from '../../../shared/http/roles.decorator.js';
import { AdminUsersService } from './admin-users.service.js';

// Usuarios (equipo; a los demás la ruta les responde 404). Lo que solo hace un administrador lleva su propio @Roles.
@ApiTags('admin')
@ApiCookieAuth()
@Roles('ADMIN', 'MODERATOR')
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly users: AdminUsersService) {}

  @Get()
  @ApiOperation({ summary: 'Usuarios (?status=&role=&q=&page=)' })
  list(@Query({ schema: adminUserListQuerySchema }) query: AdminUserListQuery): Promise<AdminUserListResponse> {
    return this.users.list(query);
  }

  @Post()
  @Roles('ADMIN')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Registrar a una persona (sin contraseña) y generar el enlace para que la cree' })
  create(
    @CurrentAuth() auth: AuthContext,
    @Body({ schema: adminCreateUserSchema }) body: AdminCreateUserInput,
  ): Promise<AdminCreateUserResponse> {
    return this.users.create(body, auth);
  }

  @Patch(':id/role')
  @Roles('ADMIN')
  @HttpCode(204)
  @Throttle({ default: AUTH_LIMITS.changeRole })
  @ApiOperation({ summary: 'Cambiar el rol (pide la contraseña del administrador); cierra las sesiones de la persona' })
  setRole(
    @CurrentAuth() auth: AuthContext,
    @Param('id', { schema: userIdSchema }) id: number,
    @Body({ schema: adminUserRoleSchema }) body: AdminUserRoleInput,
  ): Promise<void> {
    return this.users.setRole(id, body, auth);
  }

  @Patch(':id/status')
  @HttpCode(204)
  @ApiOperation({ summary: 'Suspender o reactivar una cuenta' })
  setStatus(
    @CurrentAuth() auth: AuthContext,
    @Param('id', { schema: userIdSchema }) id: number,
    @Body({ schema: adminUserStatusSchema }) body: AdminUserStatusInput,
  ): Promise<void> {
    return this.users.setStatus(id, body.status, auth);
  }

  @Post(':id/password-link')
  @Roles('ADMIN')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Generar un enlace para que el usuario cambie su contraseña' })
  passwordLink(
    @CurrentAuth() auth: AuthContext,
    @Param('id', { schema: userIdSchema }) id: number,
  ): Promise<PasswordLinkResponse> {
    return this.users.passwordLink(id, auth);
  }
}
