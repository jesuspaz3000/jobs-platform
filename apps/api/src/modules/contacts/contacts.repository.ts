import { Inject, Injectable } from '@nestjs/common';
import { and, count, countDistinct, desc, eq, gt, inArray, isNull, ne, sql } from 'drizzle-orm';
import { DB, type Database, type Tx } from '../../shared/database/database.module.js';
import { users } from '../identity/identity.schema.js';
import { media } from '../media/media.schema.js';
import { contactReveals, postInterests } from './contacts.schema.js';

type Executor = Database | Tx;

const isCurrent = () => and(isNull(postInterests.withdrawnAt), eq(users.status, 'ACTIVE'));

@Injectable()
export class ContactsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.db.transaction(fn);
  }

  /** Bloquea la cuenta: dos pedidos simultáneos no se saltan el límite diario. */
  async lockUser(userId: number, tx: Tx): Promise<void> {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update');
  }

  /** Personas distintas (sin contar a `targetUserId`) cuyo contacto pidió desde `since`. */
  async countOtherTargets(viewerId: number, targetUserId: number, since: Date, tx: Executor): Promise<number> {
    const [row] = await tx
      .select({ total: countDistinct(contactReveals.targetUserId) })
      .from(contactReveals)
      .where(and(eq(contactReveals.viewerId, viewerId), ne(contactReveals.targetUserId, targetUserId), gt(contactReveals.lastAt, since)));
    return row.total;
  }

  async saveReveal(viewerId: number, targetUserId: number, postId: number | null, tx: Executor): Promise<void> {
    await tx
      .insert(contactReveals)
      .values({ viewerId, targetUserId, postId })
      .onConflictDoUpdate({
        target: [contactReveals.viewerId, contactReveals.targetUserId, contactReveals.postId],
        set: { lastAt: new Date() },
      });
  }

  async findInterest(postId: number, userId: number, tx: Executor = this.db) {
    const [row] = await tx
      .select()
      .from(postInterests)
      .where(and(eq(postInterests.postId, postId), eq(postInterests.userId, userId)))
      .limit(1);
    return row;
  }

  async countInterestsSince(userId: number, since: Date, tx: Executor): Promise<number> {
    const [row] = await tx
      .select({ total: count() })
      .from(postInterests)
      .where(and(eq(postInterests.userId, userId), gt(postInterests.createdAt, since)));
    return row.total;
  }

  async insertInterest(postId: number, userId: number, message: string | null, tx: Executor): Promise<void> {
    await tx.insert(postInterests).values({ postId, userId, message });
  }

  async restoreInterest(id: number, message: string | null, tx: Executor): Promise<void> {
    await tx.update(postInterests).set({ message, withdrawnAt: null }).where(eq(postInterests.id, id));
  }

  async withdrawInterest(postId: number, userId: number): Promise<void> {
    await this.db
      .update(postInterests)
      .set({ withdrawnAt: new Date() })
      .where(and(eq(postInterests.postId, postId), eq(postInterests.userId, userId), isNull(postInterests.withdrawnAt)));
  }

  /** Interesados de un aviso, los más nuevos primero. */
  async listInterests(postId: number) {
    return this.db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        headline: users.headline,
        phone: users.phone,
        avatarPublicId: media.publicId,
        avatarWidth: media.width,
        avatarHeight: media.height,
        message: postInterests.message,
        createdAt: postInterests.createdAt,
        seenAt: postInterests.seenAt,
        contactedAt: postInterests.contactedAt,
      })
      .from(postInterests)
      .innerJoin(users, eq(users.id, postInterests.userId))
      .leftJoin(media, eq(media.id, users.avatarMediaId))
      .where(and(eq(postInterests.postId, postId), isCurrent()))
      .orderBy(desc(postInterests.createdAt), desc(postInterests.id))
      .limit(200);
  }

  async countUnseen(postId: number, tx: Executor = this.db): Promise<number> {
    const [row] = await tx
      .select({ total: count() })
      .from(postInterests)
      .innerJoin(users, eq(users.id, postInterests.userId))
      .where(and(eq(postInterests.postId, postId), isNull(postInterests.seenAt), isCurrent()));
    return row.total;
  }

  async markSeen(postId: number): Promise<void> {
    await this.db
      .update(postInterests)
      .set({ seenAt: new Date() })
      .where(and(eq(postInterests.postId, postId), isNull(postInterests.seenAt)));
  }

  /** El autor le escribe a un interesado (solo cuenta la primera vez). */
  async markContacted(postId: number, userId: number): Promise<boolean> {
    const rows = await this.db
      .update(postInterests)
      .set({ contactedAt: new Date() })
      .where(and(eq(postInterests.postId, postId), eq(postInterests.userId, userId), isNull(postInterests.contactedAt)))
      .returning({ id: postInterests.id });
    if (rows.length > 0) return true;
    return !!(await this.findInterest(postId, userId));
  }

  /** Interesados vigentes a los que el autor no escribió (para avisarles que ya se cubrió). */
  async notContacted(postId: number) {
    return this.db
      .select({ id: users.id, firstName: users.firstName, email: users.email })
      .from(postInterests)
      .innerJoin(users, eq(users.id, postInterests.userId))
      .where(and(eq(postInterests.postId, postId), isNull(postInterests.contactedAt), isCurrent()));
  }

  /** Contactos e interesados de cada aviso (solo para su autor). */
  async statsOf(postIds: number[]) {
    if (postIds.length === 0) return { contacts: [], interests: [] };
    const [contacts, interests] = await Promise.all([
      this.db
        .select({ postId: contactReveals.postId, total: count() })
        .from(contactReveals)
        .where(inArray(contactReveals.postId, postIds))
        .groupBy(contactReveals.postId),
      this.db
        .select({
          postId: postInterests.postId,
          total: count(),
          unseen: sql<number>`count(*) filter (where ${postInterests.seenAt} is null)`.mapWith(Number),
        })
        .from(postInterests)
        .innerJoin(users, eq(users.id, postInterests.userId))
        .where(and(inArray(postInterests.postId, postIds), isCurrent()))
        .groupBy(postInterests.postId),
    ]);
    return { contacts, interests };
  }
}
