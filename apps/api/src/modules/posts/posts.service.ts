import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  type AdminPostListQuery,
  type AdminPostListResponse,
  type AdminPostRow,
  likePattern,
  MAX_OPEN_POSTS,
  paginated,
  type PayPeriod,
  type PostDuration,
  type PostInput,
  type PostListQuery,
  type PostListResponse,
  type PostResponse,
  type PostStatus,
  type PostSummary,
  type PostType,
  POST_TTL_DAYS,
} from '@jobs/contracts';
import type { Tx } from '../../shared/database/database.module.js';
import type { AuthContext } from '../../shared/http/request-context.js';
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

  /** Detalle. Un aviso pausado, cubierto, vencido o dado de baja solo lo ven su autor y los administradores. */
  async get(id: number, viewer: AuthContext | undefined): Promise<PostResponse> {
    const row = await this.repo.findById(id);
    const canSeeHidden = !!viewer && (viewer.user.id === row?.authorId || viewer.user.role === 'ADMIN');
    if (!row || (!isVisible(row) && !canSeeHidden)) throw new NotFoundException(NOT_FOUND);
    return this.toResponse(row, await this.related([row]));
  }

  // ---------- Mis avisos ----------

  async mine(authorId: number): Promise<PostResponse[]> {
    const { rows } = await this.repo.list({ authorId }, { limit: 100, offset: 0 });
    const related = await this.related(rows);
    return rows.map((row) => this.toResponse(row, related));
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
    const row = await this.repo.findById(id);
    if (!row || row.authorId !== authorId) throw new NotFoundException(NOT_FOUND);
    if (row.status === 'HIDDEN') throw new ForbiddenException('Este aviso fue dado de baja por moderación y no se puede modificar.');
    return row;
  }

  private async loadOwn(authorId: number, id: number): Promise<PostResponse> {
    const row = await this.repo.findById(id);
    if (!row || row.authorId !== authorId) throw new NotFoundException(NOT_FOUND);
    return this.toResponse(row, await this.related([row]));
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

  private toResponse(row: PostRow, related: Related): PostResponse {
    return {
      ...this.toSummary(row, related),
      description: row.description,
      districtUbigeo: row.districtUbigeo,
      locationReference: row.locationReference,
      images: related.images.filter((i) => i.postId === row.id).map(toMediaResponse),
      whatsappPhone: isVisible(row) ? row.authorPhone : null,
      status: row.status as PostStatus,
      // Todo aviso nace con fecha de vencimiento (columna nullable solo por historia).
      expiresAt: (row.expiresAt ?? row.createdAt).toISOString(),
      isExpired: row.isExpired,
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
