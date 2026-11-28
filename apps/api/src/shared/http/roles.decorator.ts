import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '@jobs/contracts';

export const ROLES_KEY = 'roles';

/** Restringe una ruta (o controller) a ciertos roles. Ej.: @Roles('ADMIN'). Lo valida el RolesGuard. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
