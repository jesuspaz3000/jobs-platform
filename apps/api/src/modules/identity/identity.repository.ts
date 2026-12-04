import { Inject, Injectable } from '@nestjs/common';
import type { UserRole, UserStatus } from '@jobs/contracts';
import { and, count, desc, eq, gt, ilike, inArray, isNull, or, sql } from 'drizzle-orm';
import { DB, type Database, type Tx } from '../../shared/database/database.module.js';
import { media } from '../media/media.schema.js';
import { posts } from '../posts/posts.schema.js';
import { passwordResetTokens, users } from './identity.schema.js';

type Executor = Database | Tx;

// Consultas del módulo de identidad (las reglas viven en los servicios).
@Injectable()
export class IdentityRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.db.transaction(fn);
  }

  async findUserByEmail(email: string, tx: Executor = this.db) {
    const [user] = await tx.select().from(users).where(eq(users.email, email)).limit(1);
    return user;
  }

  async findUserByPhone(phone: string, tx: Executor = this.db) {
    const [user] = await tx.select().from(users).where(eq(users.phone, phone)).limit(1);
    return user;
  }

  async findUserById(id: number, tx: Executor = this.db) {
    const [user] = await tx.select().from(users).where(eq(users.id, id)).limit(1);
    return user;
  }

  /** Id público de la foto de perfil (para armar su URL). */
  async avatarPublicId(mediaId: number | null, tx: Executor = this.db): Promise<string | null> {
    if (mediaId === null) return null;
    const [row] = await tx.select({ publicId: media.publicId }).from(media).where(eq(media.id, mediaId)).limit(1);
    return row?.publicId ?? null;
  }

  async insertUser(values: typeof users.$inferInsert, tx: Executor = this.db) {
    const [user] = await tx.insert(users).values(values).returning();
    return user;
  }

  /** Suma un intento fallido y devuelve el total (atómico: dos intentos simultáneos cuentan los dos). */
  async incrementFailedLogins(userId: number): Promise<number> {
    const [row] = await this.db
      .update(users)
      .set({ failedLoginAttempts: sql`${users.failedLoginAttempts} + 1` })
      .where(eq(users.id, userId))
      .returning({ attempts: users.failedLoginAttempts });
    return row?.attempts ?? 0;
  }

  async lockUser(userId: number, until: Date): Promise<void> {
    await this.db.update(users).set({ lockedUntil: until, failedLoginAttempts: 0 }).where(eq(users.id, userId));
  }

  async markSuccessfulLogin(userId: number): Promise<void> {
    await this.db
      .update(users)
      .set({ failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() })
      .where(eq(users.id, userId));
  }

  /** Bloquea la fila del usuario hasta el fin de la transacción. */
  async lockUserRow(userId: number, tx: Tx) {
    const [user] = await tx.select().from(users).where(eq(users.id, userId)).for('update').limit(1);
    return user;
  }

  async setEmail(userId: number, email: string, tx: Executor = this.db): Promise<void> {
    await tx.update(users).set({ email, emailVerifiedAt: null }).where(eq(users.id, userId));
  }

  async setPassword(userId: number, passwordHash: string, tx: Executor = this.db): Promise<void> {
    await tx
      .update(users)
      .set({ passwordHash, failedLoginAttempts: 0, lockedUntil: null })
      .where(eq(users.id, userId));
  }

  // ---------- Panel admin ----------

  /** Página de usuarios, los más nuevos primero. `q` y `phone` ya vienen como patrón ILIKE. */
  async listUsers(f: { status?: UserStatus; role?: UserRole; q?: string; phone?: string }, page: { limit: number; offset: number }) {
    const where = and(
      f.status ? eq(users.status, f.status) : undefined,
      f.role ? eq(users.role, f.role) : undefined,
      f.q
        ? or(
            ilike(sql`${users.firstName} || ' ' || ${users.lastName}`, f.q),
            ilike(users.email, f.q),
            f.phone ? ilike(users.phone, f.phone) : undefined,
          )
        : undefined,
    );
    const [rows, [{ total }]] = await Promise.all([
      this.db
        .select({
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          phone: users.phone,
          email: users.email,
          role: users.role,
          status: users.status,
          createdAt: users.createdAt,
          lastLoginAt: users.lastLoginAt,
        })
        .from(users)
        .where(where)
        .orderBy(desc(users.createdAt), desc(users.id))
        .limit(page.limit)
        .offset(page.offset),
      this.db.select({ total: count() }).from(users).where(where),
    ]);
    return { rows, total };
  }

  async countPostsByAuthor(userIds: number[]): Promise<Map<number, number>> {
    if (userIds.length === 0) return new Map();
    const rows = await this.db
      .select({ authorId: posts.authorId, total: count() })
      .from(posts)
      .where(inArray(posts.authorId, userIds))
      .groupBy(posts.authorId);
    return new Map(rows.map((r) => [r.authorId, r.total]));
  }

  async setUserStatus(userId: number, status: UserStatus, tx: Executor = this.db): Promise<void> {
    await tx.update(users).set({ status }).where(eq(users.id, userId));
  }

  async setUserRole(userId: number, role: UserRole, tx: Executor = this.db): Promise<void> {
    await tx.update(users).set({ role }).where(eq(users.id, userId));
  }

  // ---------- Enlaces para cambiar la contraseña ----------

  async countResetTokensSince(userId: number, since: Date, tx: Executor = this.db): Promise<number> {
    const [row] = await tx
      .select({ total: count() })
      .from(passwordResetTokens)
      .where(and(eq(passwordResetTokens.userId, userId), gt(passwordResetTokens.createdAt, since)));
    return row?.total ?? 0;
  }

  async insertResetToken(values: typeof passwordResetTokens.$inferInsert, tx: Executor = this.db): Promise<void> {
    await tx.insert(passwordResetTokens).values(values);
  }

  private validResetToken(tokenHash: string) {
    return and(
      eq(passwordResetTokens.tokenHash, tokenHash),
      isNull(passwordResetTokens.usedAt),
      gt(passwordResetTokens.expiresAt, new Date()),
    );
  }

  async isResetTokenValid(tokenHash: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: passwordResetTokens.id })
      .from(passwordResetTokens)
      .where(this.validResetToken(tokenHash))
      .limit(1);
    return !!row;
  }

  /** Marca el enlace como usado y devuelve su usuario; undefined si ya no vale. */
  async consumeResetToken(tokenHash: string, tx: Executor = this.db): Promise<number | undefined> {
    const [row] = await tx
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(this.validResetToken(tokenHash))
      .returning({ userId: passwordResetTokens.userId });
    return row?.userId;
  }

  async invalidateResetTokens(userId: number, tx: Executor = this.db): Promise<void> {
    await tx
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(and(eq(passwordResetTokens.userId, userId), isNull(passwordResetTokens.usedAt)));
  }
}
