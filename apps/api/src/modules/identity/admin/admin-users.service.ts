import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  type AdminCreateUserInput,
  type AdminCreateUserResponse,
  type AdminUserListQuery,
  type AdminUserListResponse,
  type AdminUserRoleInput,
  type AdminUserRow,
  likePattern,
  outranks,
  paginated,
  type PasswordLinkResponse,
  type UserRole,
  type UserStatus,
} from '@jobs/contracts';
import type { Tx } from '../../../shared/database/database.module.js';
import { isUniqueViolation } from '../../../shared/database/pg-errors.js';
import type { AuthContext } from '../../../shared/http/request-context.js';
import { PHONE_TAKEN } from '../auth/auth.service.js';
import { PasswordResetService } from '../auth/password-reset.service.js';
import { PasswordService } from '../auth/password.service.js';
import { generateToken } from '../auth/session-token.js';
import { SessionsService } from '../auth/sessions.service.js';
import { IdentityRepository } from '../identity.repository.js';

@Injectable()
export class AdminUsersService {
  private readonly logger = new Logger(AdminUsersService.name);

  constructor(
    private readonly repo: IdentityRepository,
    private readonly sessions: SessionsService,
    private readonly passwords: PasswordService,
    private readonly passwordReset: PasswordResetService,
  ) {}

  async list(query: AdminUserListQuery): Promise<AdminUserListResponse> {
    // "987 654 321" o "+51 987-654-321": el celular se guarda sin espacios ni guiones.
    const digits = query.q?.replace(/[\s\-+().]/g, '');
    const filters = {
      status: query.status,
      role: query.role,
      q: query.q ? likePattern(query.q) : undefined,
      phone: digits && /^\d{3,}$/.test(digits) ? likePattern(digits) : undefined,
    };
    const { rows, total } = await this.repo.listUsers(filters, {
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
    });
    const counts = await this.repo.countPostsByAuthor(rows.map((r) => r.id));
    const items: AdminUserRow[] = rows.map((r) => ({
      ...r,
      role: r.role as UserRole,
      status: r.status as UserStatus,
      postsCount: counts.get(r.id) ?? 0,
      createdAt: r.createdAt.toISOString(),
      lastLoginAt: r.lastLoginAt?.toISOString() ?? null,
    }));
    return paginated(items, total, query);
  }

  /**
   * Registro asistido (la persona no sabe hacerlo sola). Nadie conoce la contraseña: se guarda una al azar
   * hasta que su dueño la crea con el enlace. Su perfil no se publica hasta que ingrese por primera vez.
   */
  async create(input: AdminCreateUserInput, admin: AuthContext): Promise<AdminCreateUserResponse> {
    const passwordHash = await this.passwords.hash(generateToken());
    try {
      const result = await this.repo.transaction(async (tx) => {
        const { id, firstName, lastName, phone } = await this.repo.insertUser({ ...input, passwordHash }, tx);
        return { user: { id, firstName, lastName, phone }, link: await this.passwordReset.createAdminLink(id, tx) };
      });
      this.logger.warn(`Admin ${admin.user.id} registró la cuenta ${result.user.id}`);
      return result;
    } catch (error) {
      if (isUniqueViolation(error, 'users_phone_unique')) throw new ConflictException(PHONE_TAKEN);
      throw error;
    }
  }

  /** Cambia el rol, cierra las sesiones de la persona y anula sus enlaces de contraseña. */
  async setRole(id: number, { role, currentPassword }: AdminUserRoleInput, admin: AuthContext): Promise<void> {
    if (id === admin.user.id) throw new ForbiddenException('No puedes cambiar tu propio rol.');
    const me = await this.repo.findUserById(admin.user.id);
    if (!(await this.passwords.verify(me?.passwordHash, currentPassword))) {
      throw new BadRequestException('currentPassword: Contraseña incorrecta');
    }
    const previous = await this.repo.transaction(async (tx) => {
      // Se bloquean las dos filas, siempre en el mismo orden: si dos administradores se quitan el rol
      // a la vez, el segundo ya no lo es y siempre queda al menos uno.
      const rows = new Map<number, Awaited<ReturnType<IdentityRepository['lockUserRow']>>>();
      for (const rowId of [id, admin.user.id].sort((a, b) => a - b)) rows.set(rowId, await this.repo.lockUserRow(rowId, tx));
      const actor = rows.get(admin.user.id);
      if (actor?.role !== 'ADMIN' || actor.status !== 'ACTIVE') throw new NotFoundException();
      const user = rows.get(id);
      if (!user) throw new NotFoundException('Usuario no encontrado');
      if (user.role === role) return null;
      if (role !== 'USER' && user.status !== 'ACTIVE') throw new ForbiddenException('La cuenta está suspendida: reactívala primero.');
      await this.repo.setUserRole(id, role, tx);
      await this.sessions.revokeAllForUser(id, tx);
      await this.repo.invalidateResetTokens(id, tx);
      return user.role;
    });
    if (previous) this.logger.warn(`Admin ${admin.user.id} cambió el rol de la cuenta ${id}: ${previous} -> ${role}`);
  }

  /**
   * Suspender: cierra sus sesiones y anula sus enlaces de contraseña. Sus avisos y su perfil dejan de verse
   * (esas consultas exigen cuenta activa) y reaparecen al reactivarla.
   */
  async setStatus(id: number, status: UserStatus, admin: AuthContext): Promise<void> {
    await this.repo.transaction(async (tx) => {
      await this.manageable(id, admin, tx);
      await this.repo.setUserStatus(id, status, tx);
      if (status === 'SUSPENDED') {
        await this.sessions.revokeAllForUser(id, tx);
        await this.repo.invalidateResetTokens(id, tx);
      }
    });
    this.logger.warn(`${admin.user.role} ${admin.user.id} cambió la cuenta ${id} a ${status}`);
  }

  /** Enlace para cambiar la contraseña, para quien no tiene correo: se le envía a su WhatsApp registrado. */
  async passwordLink(id: number, admin: AuthContext): Promise<PasswordLinkResponse> {
    const link = await this.repo.transaction(async (tx) => {
      const user = await this.manageable(id, admin, tx);
      if (user.status !== 'ACTIVE') throw new ForbiddenException('La cuenta está suspendida: reactívala primero.');
      return this.passwordReset.createAdminLink(id, tx);
    });
    this.logger.warn(`Admin ${admin.user.id} generó un enlace de contraseña para la cuenta ${id}`);
    return link;
  }

  /** Solo cuentas de menor rango: ni la propia ni la de un igual (toma de cuentas, quedarse sin acceso). */
  private async manageable(id: number, actor: AuthContext, tx: Tx) {
    const user = await this.repo.lockUserRow(id, tx);
    if (!user) throw new NotFoundException('Usuario no encontrado');
    if (!outranks(actor.user.role, user.role as UserRole)) {
      throw new ForbiddenException('No puedes cambiar la cuenta de alguien con tu mismo rol o uno mayor.');
    }
    return user;
  }
}
