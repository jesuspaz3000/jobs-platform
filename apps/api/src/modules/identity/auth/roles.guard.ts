import { type CanActivate, type ExecutionContext, Injectable, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '@jobs/contracts';
import type { Request } from 'express';
import { ROLES_KEY } from '../../../shared/http/roles.decorator.js';

/**
 * Guard GLOBAL (corre después del SessionGuard): aplica @Roles(...).
 * Responde 404 (no 403) a quien no tiene el rol: no revela que la ruta de administración existe.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    if (ctx.getType() !== 'http') return true;
    const required = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!required?.length) return true;

    const role = ctx.switchToHttp().getRequest<Request>().auth?.user.role;
    if (role && required.includes(role)) return true;
    throw new NotFoundException();
  }
}
