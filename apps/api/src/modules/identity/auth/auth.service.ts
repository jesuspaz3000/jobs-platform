import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { type ChangeEmailInput, type LoginInput, type MeResponse, mediaPath, type RegisterInput, type SessionUser, type UserRole } from '@jobs/contracts';
import { isUniqueViolation } from '../../../shared/database/pg-errors.js';
import type { AuthContext, RequestMeta } from '../../../shared/http/request-context.js';
import { IdentityRepository } from '../identity.repository.js';
import type { users } from '../identity.schema.js';
import { parseLoginIdentifier } from './login-identifier.js';
import { isLocked, lockUntilFor } from './login-throttle.js';
import { PasswordService } from './password.service.js';
import { SessionsService } from './sessions.service.js';

const INVALID_CREDENTIALS = 'Celular, correo o contraseña incorrectos';
export const PHONE_TAKEN = 'phone: Ya existe una cuenta con ese celular';
const EMAIL_TAKEN = 'email: Ya existe una cuenta con ese correo';

export type IssuedSession = { token: string; expiresAt: Date; me: MeResponse };

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly repo: IdentityRepository,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionsService,
  ) {}

  /** Registro abierto: cualquier persona crea su cuenta y queda con la sesión iniciada. */
  async register(input: RegisterInput, meta: RequestMeta): Promise<IssuedSession> {
    // El hash es costoso (CPU): se calcula fuera de la transacción.
    const passwordHash = await this.passwords.hash(input.password);

    try {
      const result = await this.repo.transaction(async (tx) => {
        if (await this.repo.findUserByPhone(input.phone, tx)) throw new ConflictException(PHONE_TAKEN);
        if (input.email && (await this.repo.findUserByEmail(input.email, tx))) throw new ConflictException(EMAIL_TAKEN);

        const user = await this.repo.insertUser(
          {
            firstName: input.firstName,
            lastName: input.lastName,
            phone: input.phone,
            email: input.email ?? null,
            passwordHash,
            lastLoginAt: new Date(),
          },
          tx,
        );
        const session = await this.sessions.create(user.id, meta, tx);
        return { user, session };
      });

      return { token: result.session.token, expiresAt: result.session.expiresAt, me: toMe(result.user, null) };
    } catch (error) {
      // Dos registros simultáneos con el mismo dato: decide el UNIQUE de la BD.
      if (isUniqueViolation(error, 'users_phone_unique')) throw new ConflictException(PHONE_TAKEN);
      if (isUniqueViolation(error, 'users_email_unique')) throw new ConflictException(EMAIL_TAKEN);
      throw error;
    }
  }

  async login(input: LoginInput, meta: RequestMeta): Promise<IssuedSession> {
    const identifier = parseLoginIdentifier(input.identifier);
    const user = !identifier
      ? undefined
      : identifier.kind === 'email'
        ? await this.repo.findUserByEmail(identifier.value)
        : await this.repo.findUserByPhone(identifier.value);

    if (user && isLocked(user.lockedUntil)) {
      throw new HttpException('Demasiados intentos fallidos. Intenta nuevamente en unos minutos.', HttpStatus.TOO_MANY_REQUESTS);
    }

    // Siempre se verifica (aunque el usuario no exista) para no revelar por el tiempo de respuesta
    // qué celulares o correos están registrados.
    const valid = await this.passwords.verify(user?.passwordHash, input.password);

    if (!user || !valid) {
      if (user) {
        const lockUntil = lockUntilFor(await this.repo.incrementFailedLogins(user.id));
        if (lockUntil) {
          await this.repo.lockUser(user.id, lockUntil);
          this.logger.warn(`Cuenta ${user.id} bloqueada por intentos fallidos (ip ${meta.ipAddress ?? '?'})`);
        }
      }
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    if (user.status !== 'ACTIVE') throw new ForbiddenException('Tu cuenta está suspendida. Escríbenos para revisarla.');

    await this.repo.markSuccessfulLogin(user.id);
    const session = await this.sessions.create(user.id, meta);
    return { token: session.token, expiresAt: session.expiresAt, me: toMe(user, await this.repo.avatarPublicId(user.avatarMediaId)) };
  }

  async logout(auth: AuthContext): Promise<void> {
    await this.sessions.revoke(auth.sessionId);
  }

  /** Agrega o cambia el correo. Pide la contraseña: con el correo se puede recuperar la cuenta. */
  async changeEmail(userId: number, input: ChangeEmailInput): Promise<MeResponse> {
    const user = await this.repo.findUserById(userId);
    if (!(await this.passwords.verify(user?.passwordHash, input.currentPassword))) {
      throw new BadRequestException('currentPassword: Contraseña incorrecta');
    }
    try {
      await this.repo.transaction(async (tx) => {
        await this.repo.setEmail(userId, input.email, tx);
        // Los enlaces enviados al correo anterior dejan de servir.
        await this.repo.invalidateResetTokens(userId, tx);
      });
    } catch (error) {
      if (isUniqueViolation(error, 'users_email_unique')) throw new ConflictException(EMAIL_TAKEN);
      throw error;
    }
    return this.me(userId);
  }

  async me(userId: number): Promise<MeResponse> {
    const user = await this.repo.findUserById(userId);
    if (!user) throw new UnauthorizedException('Sesión inválida o expirada');
    return toMe(user, await this.repo.avatarPublicId(user.avatarMediaId));
  }
}

function toMe(user: typeof users.$inferSelect, avatarPublicId: string | null): MeResponse {
  const sessionUser: SessionUser = {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    role: user.role as UserRole,
    avatarUrl: avatarPublicId ? mediaPath(avatarPublicId) : null,
    districtUbigeo: user.districtUbigeo,
  };
  return { user: sessionUser };
}
