import { ForbiddenException, HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MAX_CONTACTS_PER_DAY, type PostInterestRow, type PostOwnerStats } from '@jobs/contracts';
import type { Env } from '../../config/env.schema.js';
import { Mailer } from '../../shared/mail/mailer.js';
import { IdentityRepository } from '../identity/index.js';
import { toMediaResponse } from '../media/index.js';
import { NotificationsService } from '../notifications/index.js';
import { ContactsRepository } from './contacts.repository.js';
import { filledMail, interestMail } from './interest.mail.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const tooMany = () =>
  new HttpException(`Llegaste al máximo de ${MAX_CONTACTS_PER_DAY} contactos por día. Inténtalo mañana.`, HttpStatus.TOO_MANY_REQUESTS);

// Contacto entre usuarios: entregar un WhatsApp (solo con sesión y con límite diario) y "Me interesa".
// Qué aviso o perfil se puede contactar lo deciden PostsService y ProfilesService.
@Injectable()
export class ContactsService {
  private readonly logger = new Logger(ContactsService.name);

  constructor(
    private readonly repo: ContactsRepository,
    private readonly identity: IdentityRepository,
    private readonly notifications: NotificationsService,
    private readonly mailer: Mailer,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /** Registra que `viewerId` pide el contacto de `targetUserId`; 429 si pasó el máximo diario. */
  async reveal(viewerId: number, targetUserId: number, postId: number | null): Promise<void> {
    if (viewerId === targetUserId) return;
    await this.repo.transaction(async (tx) => {
      await this.repo.lockUser(viewerId, tx);
      const others = await this.repo.countOtherTargets(viewerId, targetUserId, new Date(Date.now() - DAY_MS), tx);
      if (others >= MAX_CONTACTS_PER_DAY) throw tooMany();
      await this.repo.saveReveal(viewerId, targetUserId, postId, tx);
    });
  }

  async addInterest(post: { id: number; title: string; authorId: number }, userId: number, message: string | null): Promise<void> {
    if (post.authorId === userId) throw new ForbiddenException('Es tu propio aviso.');
    const notify = await this.repo.transaction(async (tx) => {
      await this.repo.lockUser(userId, tx);
      const existing = await this.repo.findInterest(post.id, userId, tx);
      if (existing) {
        await this.repo.restoreInterest(existing.id, message, tx);
        return false;
      }
      if ((await this.repo.countInterestsSince(userId, new Date(Date.now() - DAY_MS), tx)) >= MAX_CONTACTS_PER_DAY) throw tooMany();
      // Un solo correo hasta que el autor revise: no le llenamos el buzón.
      const first = (await this.repo.countUnseen(post.id, tx)) === 0;
      await this.repo.insertInterest(post.id, userId, message, tx);
      await this.notifications.newInterest(post.authorId, post.id, tx);
      return first;
    });
    if (notify) {
      this.notifyAuthor(post).catch((error: unknown) => {
        this.logger.error('No se pudo avisar al autor de un interesado', error instanceof Error ? error.stack : String(error));
      });
    }
  }

  private async notifyAuthor(post: { title: string; authorId: number }): Promise<void> {
    const author = await this.identity.findUserById(post.authorId);
    if (!author?.email) return;
    const link = new URL('/account/jobs', this.config.get('WEB_ORIGIN', { infer: true })).toString();
    await this.mailer.send(interestMail(author.email, author.firstName, post.title, link));
  }

  withdrawInterest(postId: number, userId: number): Promise<void> {
    return this.repo.withdrawInterest(postId, userId);
  }

  async isInterested(postId: number, userId: number): Promise<boolean> {
    const row = await this.repo.findInterest(postId, userId);
    return !!row && !row.withdrawnAt;
  }

  async listInterests(postId: number): Promise<PostInterestRow[]> {
    const rows = await this.repo.listInterests(postId);
    return rows.map((r) => ({
      user: {
        id: r.id,
        firstName: r.firstName,
        lastName: r.lastName,
        headline: r.headline,
        avatar: r.avatarPublicId ? toMediaResponse({ publicId: r.avatarPublicId, width: r.avatarWidth, height: r.avatarHeight }) : null,
      },
      phone: r.phone,
      message: r.message,
      isNew: !r.seenAt,
      contacted: !!r.contactedAt,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async markSeen(authorId: number, postId: number): Promise<void> {
    await Promise.all([this.repo.markSeen(postId), this.notifications.interestsSeen(authorId, postId)]);
  }

  /** El autor le escribe a un interesado: false si esa persona no está interesada en el aviso. */
  markContacted(postId: number, userId: number): Promise<boolean> {
    return this.repo.markContacted(postId, userId);
  }

  /**
   * El aviso se cubrió: a los interesados que el autor no contactó les llega "ya se cubrió"
   * (campana y correo, una sola vez por aviso). Mientras estuvo abierto no se les avisó nada.
   */
  async postFilled(post: { id: number; title: string }): Promise<void> {
    const pending = await this.repo.notContacted(post.id);
    const notified = await this.notifications.postFilled(
      pending.map((p) => p.id),
      post.id,
    );
    const link = new URL('/jobs', this.config.get('WEB_ORIGIN', { infer: true })).toString();
    for (const person of pending.filter((p) => p.email && notified.includes(p.id))) {
      this.mailer.send(filledMail(person.email!, person.firstName, post.title, link)).catch((error: unknown) => {
        this.logger.error('No se pudo avisar que el aviso se cubrió', error instanceof Error ? error.stack : String(error));
      });
    }
  }

  async statsOf(postIds: number[]): Promise<Map<number, PostOwnerStats>> {
    const { contacts, interests } = await this.repo.statsOf(postIds);
    return new Map(
      postIds.map((id) => {
        const interest = interests.find((i) => i.postId === id);
        return [
          id,
          {
            contacts: contacts.find((c) => c.postId === id)?.total ?? 0,
            interests: interest?.total ?? 0,
            newInterests: interest?.unseen ?? 0,
          },
        ];
      }),
    );
  }
}
