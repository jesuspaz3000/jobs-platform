import { Inject, Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import { DB, type Database, type Tx } from '../../shared/database/database.module.js';
import { media } from '../media/media.schema.js';
import { users } from './identity.schema.js';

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
}
