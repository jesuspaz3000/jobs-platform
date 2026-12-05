import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import type { NotificationType } from '@jobs/contracts';
import { DB, type Database, type Tx } from '../../shared/database/database.module.js';
import { posts } from '../posts/posts.schema.js';
import { notifications } from './notifications.schema.js';

type Executor = Database | Tx;

@Injectable()
export class NotificationsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  /** Suma uno a la notificación sin leer de ese aviso, o la crea. */
  async bump(userId: number, type: NotificationType, postId: number, tx: Executor = this.db): Promise<void> {
    await tx
      .insert(notifications)
      .values({ userId, type, postId })
      .onConflictDoUpdate({
        target: [notifications.userId, notifications.postId, notifications.type],
        targetWhere: sql`read_at is null`,
        set: { count: sql`${notifications.count} + 1`, updatedAt: new Date() },
      });
  }

  /** Crea una por persona, salvo a quien ya la recibió alguna vez (cerrar, reabrir y cerrar no la repite). */
  async createOnce(userIds: number[], type: NotificationType, postId: number): Promise<number[]> {
    if (userIds.length === 0) return [];
    const already = await this.db
      .select({ userId: notifications.userId })
      .from(notifications)
      .where(and(eq(notifications.type, type), eq(notifications.postId, postId), inArray(notifications.userId, userIds)));
    const fresh = userIds.filter((id) => !already.some((a) => a.userId === id));
    if (fresh.length === 0) return [];
    await this.db
      .insert(notifications)
      .values(fresh.map((userId) => ({ userId, type, postId })))
      .onConflictDoNothing();
    return fresh;
  }

  async list(userId: number, limit: number) {
    return this.db
      .select({
        id: notifications.id,
        type: notifications.type,
        postId: posts.id,
        postTitle: posts.title,
        count: notifications.count,
        readAt: notifications.readAt,
        updatedAt: notifications.updatedAt,
      })
      .from(notifications)
      .leftJoin(posts, eq(posts.id, notifications.postId))
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.updatedAt), desc(notifications.id))
      .limit(limit);
  }

  async unread(userId: number): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
    return row.total;
  }

  async markAllRead(userId: number): Promise<void> {
    await this.db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  }

  /** Al revisar la lista de interesados de un aviso, su notificación queda leída. */
  async markPostRead(userId: number, type: NotificationType, postId: number): Promise<void> {
    await this.db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(eq(notifications.userId, userId), eq(notifications.type, type), eq(notifications.postId, postId), isNull(notifications.readAt)),
      );
  }
}
