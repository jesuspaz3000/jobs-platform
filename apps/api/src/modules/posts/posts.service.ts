import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  type AdminPostListQuery,
  type AdminPostListResponse,
  type AdminPostRow,
  type ContactMode,
  type ContactResponse,
  isStaff,
  likePattern,
  MAX_OPEN_POSTS,
  paginated,
  type PayPeriod,
  type PostDuration,
  type PostInput,
  type PostInterestInput,
  type PostInterestRow,
  type PostListQuery,
  type PostListResponse,
  type PostOwnerStats,
  type PostResponse,
  type PostStatus,
  type PostSummary,
  type PostType,
  POST_TTL_DAYS,
} from '@jobs/contracts';
import type { Tx } from '../../shared/database/database.module.js';
import type { AuthContext } from '../../shared/http/request-context.js';
import { ContactsService } from '../contacts/index.js';
import { MediaService, toMediaResponse } from '../media/index.js';
import { type PostFilters, type PostRow, PostsRepository, type PostValues } from './posts.repository.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const newExpiry = () => new Date(Date.now() + POST_TTL_DAYS * DAY_MS);

const NOT_FOUND = 'Aviso no encontrado';
const TOO_MANY = `Puedes tener hasta ${MAX_OPEN_POSTS} avisos abiertos. Marca como cubierto o borra alguno para publicar otro.`;

type Related = {
  trades: Awaited<ReturnType<PostsRepository['tradesOf']>>;
  images: Awaited<ReturnType<PostsRepository['imagesOf']>>;
};

const isVisible = (row: PostRow) => row.status === 'ACTIVE' && !row.isExpired && row.authorStatus === 'ACTIVE';

// Avisos: listado público, detalle, "Mis avisos" (publicar, editar, pausar, cubierto, renovar)
// y moderación. Las respuestas ya vienen listas para mostrar.
@Injectable()
export class PostsService {
  constructor(
    private readonly repo: PostsRepository,
    private readonly media: MediaService,
    private readonly contacts: ContactsService,
  ) {}

  // ---------- Público ----------

  async list(query: PostListQuery): Promise<PostListResponse> {
    const filters: PostFilters = {
      visibleOnly: true,
      type: query.type,
      tradeSlug: query.trade,
      districtUbigeo: query.district,
      // El distrito ya define la provincia; si vienen los dos, manda el distrito.
      provinceCode: query.district ? undefined : query.province,
    };
    const { rows, total } = await this.repo.list(filters, { limit: query.pageSize, offset: (query.page - 1) * query.pageSize });
    const related = await this.related(rows);
    return paginated(
      rows.map((row) => this.toSummary(row, related)),
      total,
      query,
    );
  }

  /** Detalle. Un aviso pausado, cubierto, vencido o dado de baja solo lo ven su autor y el equipo. */
  async get(id: number, viewer: AuthContext | undefined): Promise<PostResponse> {
    const row = await this.repo.findById(id);
    const canSeeHidden = !!viewer && (viewer.user.id === row?.authorId || isStaff(viewer.user.role));
    if (!row || (!isVisible(row) && !canSeeHidden)) throw new NotFoundException(NOT_FOUND);
    if (viewer?.user.id === row.authorId) return this.loadOwn(row.authorId, id);
    const [related, myInterest] = await Promise.all([this.related([row]), viewer ? this.contacts.isInterested(id, viewer.user.id) : false]);
    return this.toResponse(row, related, { myInterest });
  }

  // ---------- Contacto (con sesión) ----------

  /** WhatsApp del autor. El número nunca viaja con el aviso: se pide al tocar "Escribir por WhatsApp". */
  async contact(id: number, viewer: AuthContext): Promise<ContactResponse> {
    const row = await this.contactable(id, 'WHATSAPP');
    await this.contacts.reveal(viewer.user.id, row.authorId, id);
    return { whatsappPhone: row.authorPhone };
  }

  async addInterest(id: number, viewer: AuthContext, { message }: PostInterestInput): Promise<void> {
    const row = await this.contactable(id, 'INTEREST');
    await this.contacts.addInterest(row, viewer.user.id, message);
  }

  withdrawInterest(id: number, viewer: AuthContext): Promise<void> {
    return this.contacts.withdrawInterest(id, viewer.user.id);
  }

  private async contactable(id: number, mode: ContactMode): Promise<PostRow> {
    const row = await this.repo.findById(id);
    if (!row || !isVisible(row)) throw new NotFoundException(NOT_FOUND);
    if (row.contactMode !== mode) throw new ForbiddenException('Este aviso cambió la forma de contacto. Recarga la página.');
    return row;
  }

  // ---------- Mis avisos ----------

  async mine(authorId: number): Promise<PostResponse[]> {
    const { rows } = await this.repo.list({ authorId }, { limit: 100, offset: 0 });
    const [related, stats] = await Promise.all([this.related(rows), this.contacts.statsOf(rows.map((r) => r.id))]);
    return rows.map((row) => this.toResponse(row, related, { stats: stats.get(row.id) }));
  }

  /** Interesados de un aviso propio (con su celular: aceptaron compartirlo). */
  async interests(authorId: number, id: number): Promise<PostInterestRow[]> {
    await this.ownRow(authorId, id);
    return this.contacts.listInterests(id);
  }

  async markInterestsSeen(authorId: number, id: number): Promise<void> {
    await this.ownRow(authorId, id);
    await this.contacts.markSeen(authorId, id);
  }

  /** El autor le escribió a un interesado (botón de WhatsApp de la lista). */
  async markInterestContacted(authorId: number, id: number, userId: number): Promise<void> {
    await this.ownRow(authorId, id);
    if (!(await this.contacts.markContacted(id, userId))) throw new NotFoundException('Esa persona no está interesada en este aviso.');
  }

  async create(authorId: number, input: PostInput): Promise<PostResponse> {
    const id = await this.repo.transaction(async (tx) => {
      if ((await this.repo.countOpen(authorId, tx)) >= MAX_OPEN_POSTS) throw new BadRequestException(TOO_MANY);
      const { values, tradeIds, mediaIds } = await this.prepare(authorId, input, tx);
      const postId = await this.repo.insert(authorId, values, newExpiry(), tx);
      await this.repo.replaceTrades(postId, tradeIds, tx);
      await this.repo.replaceImages(postId, mediaIds, tx);
      return postId;
    });
    return this.loadOwn(authorId, id);
  }

  async update(authorId: number, id: number, input: PostInput): Promise<PostResponse> {
    await this.ownEditable(authorId, id);
    await this.repo.transaction(async (tx) => {
      const { values, tradeIds, mediaIds } = await this.prepare(authorId, input, tx);
      if (!(await this.repo.update(authorId, id, values, tx))) throw new NotFoundException(NOT_FOUND);
      await this.repo.replaceTrades(id, tradeIds, tx);
      await this.repo.replaceImages(id, mediaIds, tx);
    });
    return this.loadOwn(authorId, id);
  }

  /** Pausar, reactivar o marcar como cubierto. Reactivar un aviso vencido lo renueva. */
  async setStatus(authorId: number, id: number, status: Extract<PostStatus, 'ACTIVE' | 'PAUSED' | 'CLOSED'>): Promise<PostResponse> {
    const row = await this.ownEditable(authorId, id);
    if (status === 'ACTIVE') return this.reopen(authorId, row);
    await this.repo.setStatus(id, { status });
    // Cubierto: a los interesados que no contactó les llega "ya se cubrió" (una vez por aviso).
    if (status === 'CLOSED' && row.status !== 'CLOSED' && row.type === 'HIRING') await this.contacts.postFilled(row);
    return this.loadOwn(authorId, id);
  }

  /** Renovar: vuelve a estar activo por POST_TTL_DAYS días desde hoy. */
  async renew(authorId: number, id: number): Promise<PostResponse> {
    return this.reopen(authorId, await this.ownEditable(authorId, id), true);
  }

  async remove(authorId: number, id: number): Promise<void> {
    if (!(await this.repo.delete(authorId, id))) throw new NotFoundException(NOT_FOUND);
  }

  // ---------- Moderación ----------

  async adminList(query: AdminPostListQuery): Promise<AdminPostListResponse> {
    const filters: PostFilters = { status: query.status, q: query.q ? likePattern(query.q) : undefined };
    const { rows, total } = await this.repo.list(filters, { limit: query.pageSize, offset: (query.page - 1) * query.pageSize });
    const related = await this.related(rows);
    const items: AdminPostRow[] = rows.map((row) => ({
      ...this.toSummary(row, related),
      status: row.status as PostStatus,
      isExpired: row.isExpired,
      authorPhone: row.authorPhone,
    }));
    return paginated(items, total, query);
  }

  async adminSetStatus(id: number, status: Extract<PostStatus, 'ACTIVE' | 'HIDDEN'>, admin: AuthContext): Promise<PostResponse> {
    const row = await this.repo.findById(id);
    if (!row) throw new NotFoundException(NOT_FOUND);
    // Un moderador no restaura el aviso que le dieron de baja.
    if (row.authorId === admin.user.id && admin.user.role !== 'ADMIN')
      throw new ForbiddenException('No puedes moderar tus propios avisos.');
    await this.repo.setStatus(id, { status });
    return this.get(id, admin);
  }

  // ---------- Internos ----------

  private async reopen(authorId: number, row: PostRow, forceRenew = false): Promise<PostResponse> {
    // Volver a abrir uno cubierto cuenta para el máximo de avisos abiertos.
    if (row.status === 'CLOSED' && (await this.repo.countOpen(authorId)) >= MAX_OPEN_POSTS) throw new BadRequestException(TOO_MANY);
    const renew = forceRenew || row.isExpired;
    await this.repo.setStatus(row.id, { status: 'ACTIVE', ...(renew && { expiresAt: newExpiry() }) });
    return this.loadOwn(authorId, row.id);
  }

  /** Aviso del autor que todavía puede cambiar (uno dado de baja por moderación ya no). */
  private async ownEditable(authorId: number, id: number): Promise<PostRow> {
    const row = await this.ownRow(authorId, id);
    if (row.status === 'HIDDEN') throw new ForbiddenException('Este aviso fue dado de baja por moderación y no se puede modificar.');
    return row;
  }

  private async loadOwn(authorId: number, id: number): Promise<PostResponse> {
    const row = await this.ownRow(authorId, id);
    const [related, stats] = await Promise.all([this.related([row]), this.contacts.statsOf([id])]);
    return this.toResponse(row, related, { stats: stats.get(id) });
  }

  private async ownRow(authorId: number, id: number): Promise<PostRow> {
    const row = await this.repo.findById(id);
    if (!row || row.authorId !== authorId) throw new NotFoundException(NOT_FOUND);
    return row;
  }

  /** Valida distrito, oficios y fotos (todas del autor) y arma los valores a guardar. */
  private async prepare(authorId: number, input: PostInput, tx: Tx) {
    if (!(await this.repo.isActiveDistrict(input.districtUbigeo, tx))) {
      throw new BadRequestException('districtUbigeo: Elige un distrito de la lista');
    }
    const ids = await this.repo.tradeIds(input.tradeSlugs, tx);
    const images = await this.media.resolveOwned(authorId, input.imageIds, tx);
    const values: PostValues = {
      type: input.type,
      title: input.title,
      description: input.description,
      districtUbigeo: input.districtUbigeo,
      locationReference: input.locationReference,
      workersNeeded: input.workersNeeded,
      payAmount: input.payAmount,
      payPeriod: input.payPeriod,
      startDate: input.startDate,
      duration: input.duration,
      contactMode: input.contactMode,
    };
    return { values, tradeIds: input.tradeSlugs.map((slug) => ids.get(slug)!), mediaIds: images.map((m) => m.id) };
  }

  private async related(rows: PostRow[]): Promise<Related> {
    const ids = rows.map((r) => r.id);
    const [trades, images] = await Promise.all([this.repo.tradesOf(ids), this.repo.imagesOf(ids)]);
    return { trades, images };
  }

  private toSummary(row: PostRow, related: Related): PostSummary {
    const images = related.images.filter((i) => i.postId === row.id);
    return {
      id: row.id,
      type: row.type as PostType,
      title: row.title,
      trades: related.trades.filter((t) => t.postId === row.id).map(({ slug, name }) => ({ slug, name })),
      districtName: row.districtName,
      provinceName: row.provinceName,
      workersNeeded: row.workersNeeded,
      payAmount: row.payAmount === null ? null : Number(row.payAmount),
      payPeriod: row.payPeriod as PayPeriod,
      startDate: row.startDate,
      duration: row.duration as PostDuration | null,
      cover: images[0] ? toMediaResponse(images[0]) : null,
      imagesCount: images.length,
      author: {
        id: row.authorId,
        firstName: row.authorFirstName,
        lastName: row.authorLastName,
        headline: row.authorHeadline,
        avatar: row.avatarPublicId
          ? toMediaResponse({ publicId: row.avatarPublicId, width: row.avatarWidth, height: row.avatarHeight })
          : null,
      },
      createdAt: row.createdAt.toISOString(),
    };
  }

  private toResponse(row: PostRow, related: Related, extra: { myInterest?: boolean; stats?: PostOwnerStats } = {}): PostResponse {
    return {
      ...this.toSummary(row, related),
      description: row.description,
      districtUbigeo: row.districtUbigeo,
      locationReference: row.locationReference,
      images: related.images.filter((i) => i.postId === row.id).map(toMediaResponse),
      contactMode: row.contactMode as ContactMode,
      canContact: isVisible(row),
      myInterest: extra.myInterest ?? false,
      stats: extra.stats ?? null,
      status: row.status as PostStatus,
      // Todo aviso nace con fecha de vencimiento (columna nullable solo por historia).
      expiresAt: (row.expiresAt ?? row.createdAt).toISOString(),
      isExpired: row.isExpired,
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
