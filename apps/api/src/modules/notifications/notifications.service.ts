import { Injectable } from '@nestjs/common';
import {
  type NotificationListResponse,
  NOTIFICATIONS_LIMIT,
  type NotificationType,
  type NotificationUnreadResponse,
} from '@jobs/contracts';
import type { Tx } from '../../shared/database/database.module.js';
import { NotificationsRepository } from './notifications.repository.js';

// Notificaciones de la campana. Quién recibe qué lo deciden ContactsService y PostsService.
@Injectable()
export class NotificationsService {
  constructor(private readonly repo: NotificationsRepository) {}

  /** Un interesado más en un aviso de `authorId`. */
  newInterest(authorId: number, postId: number, tx?: Tx): Promise<void> {
    return this.repo.bump(authorId, 'NEW_INTERESTS', postId, tx);
  }

  /** "Ya se cubrió" a cada interesado (una vez por aviso). Devuelve a quiénes se les avisó recién. */
  postFilled(userIds: number[], postId: number): Promise<number[]> {
    return this.repo.createOnce(userIds, 'POST_FILLED', postId);
  }

  interestsSeen(authorId: number, postId: number): Promise<void> {
    return this.repo.markPostRead(authorId, 'NEW_INTERESTS', postId);
  }

  async list(userId: number): Promise<NotificationListResponse> {
    const [rows, unread] = await Promise.all([this.repo.list(userId, NOTIFICATIONS_LIMIT), this.repo.unread(userId)]);
    return {
      items: rows.map((r) => ({
        id: r.id,
        type: r.type as NotificationType,
        post: r.postId !== null && r.postTitle !== null ? { id: r.postId, title: r.postTitle } : null,
        count: r.count,
        read: r.readAt !== null,
        updatedAt: r.updatedAt.toISOString(),
      })),
      unread,
    };
  }

  async unread(userId: number): Promise<NotificationUnreadResponse> {
    return { unread: await this.repo.unread(userId) };
  }

  markAllRead(userId: number): Promise<void> {
    return this.repo.markAllRead(userId);
  }
}
