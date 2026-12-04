import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ForgotPasswordInput, PasswordLinkResponse, ResetPasswordInput } from '@jobs/contracts';
import type { Env } from '../../../config/env.schema.js';
import type { Tx } from '../../../shared/database/database.module.js';
import { Mailer } from '../../../shared/mail/mailer.js';
import { IdentityRepository } from '../identity.repository.js';
import { parseLoginIdentifier } from './login-identifier.js';
import { passwordResetMail } from './password-reset.mail.js';
import { PasswordService } from './password.service.js';
import { generateToken, hashToken } from './session-token.js';
import { SessionsService } from './sessions.service.js';

const TOKEN_TTL_MINUTES = 30;
/** El que genera un administrador dura más: se envía por WhatsApp y la persona puede tardar en verlo. */
const ADMIN_TOKEN_TTL_MINUTES = 120;
/** Correos por cuenta y por hora: nadie puede llenar el buzón de otra persona. */
const MAX_REQUESTS_PER_HOUR = 3;
const INVALID_TOKEN = 'Este enlace ya venció o ya se usó. Pide uno nuevo.';

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly repo: IdentityRepository,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionsService,
    private readonly mailer: Mailer,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /**
   * No espera el resultado: la respuesta es la misma y tarda lo mismo exista o no la cuenta
   * (no se puede averiguar qué celulares o correos están registrados).
   */
  request(input: ForgotPasswordInput): void {
    this.sendLink(input).catch((error: unknown) => {
      this.logger.error(
        'No se pudo enviar el correo para cambiar la contraseña',
        error instanceof Error ? error.stack : String(error),
      );
    });
  }

  private async sendLink({ identifier: raw }: ForgotPasswordInput): Promise<void> {
    const identifier = parseLoginIdentifier(raw);
    if (!identifier) return;
    const user =
      identifier.kind === 'email'
        ? await this.repo.findUserByEmail(identifier.value)
        : await this.repo.findUserByPhone(identifier.value);
    if (!user?.email || user.status !== 'ACTIVE') return;

    const token = generateToken();
    const now = Date.now();
    const created = await this.repo.transaction(async (tx) => {
      // Bloquea la fila: dos pedidos simultáneos no se saltan el máximo, ni usan un correo que se está cambiando.
      const locked = await this.repo.lockUserRow(user.id, tx);
      if (!locked || locked.email !== user.email) return false;
      const recent = await this.repo.countResetTokensSince(user.id, new Date(now - 3_600_000), tx);
      if (recent >= MAX_REQUESTS_PER_HOUR) return false;
      await this.repo.insertResetToken(
        { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(now + TOKEN_TTL_MINUTES * 60_000) },
        tx,
      );
      return true;
    });
    if (!created) return;

    await this.mailer.send(passwordResetMail(user.email, user.firstName, this.linkFor(token), TOKEN_TTL_MINUTES));
  }

  private linkFor(token: string): string {
    const link = new URL('/reset-password', this.config.get('WEB_ORIGIN', { infer: true }));
    // En el # y no en ?token=: el navegador no lo envía al servidor (no queda en logs ni en Referer).
    link.hash = `token=${token}`;
    return link.toString();
  }

  /** Enlace que genera un administrador; anula los anteriores. Los permisos los revisa AdminUsersService. */
  async createAdminLink(userId: number, tx: Tx): Promise<PasswordLinkResponse> {
    const token = generateToken();
    const expiresAt = new Date(Date.now() + ADMIN_TOKEN_TTL_MINUTES * 60_000);
    await this.repo.invalidateResetTokens(userId, tx);
    await this.repo.insertResetToken({ userId, tokenHash: hashToken(token), expiresAt }, tx);
    return { url: this.linkFor(token), expiresAt: expiresAt.toISOString() };
  }

  /** Cambia la contraseña, quita el bloqueo por intentos y cierra todas las sesiones abiertas. */
  async reset({ token, password }: ResetPasswordInput): Promise<void> {
    const tokenHash = hashToken(token);
    // Antes del hash (costoso): un enlace inválido no debe gastar CPU.
    if (!(await this.repo.isResetTokenValid(tokenHash))) throw new BadRequestException(INVALID_TOKEN);
    const passwordHash = await this.passwords.hash(password);

    await this.repo.transaction(async (tx) => {
      // Atómico: si el mismo enlace se usa dos veces a la vez, solo una gana.
      const userId = await this.repo.consumeResetToken(tokenHash, tx);
      if (!userId) throw new BadRequestException(INVALID_TOKEN);
      await this.repo.setPassword(userId, passwordHash, tx);
      await this.repo.invalidateResetTokens(userId, tx);
      await this.sessions.revokeAllForUser(userId, tx);
    });
  }
}
