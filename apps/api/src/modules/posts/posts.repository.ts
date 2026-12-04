import { Inject, Injectable } from '@nestjs/common';
import type { ContactMode, PayPeriod, PostDuration, PostStatus, PostType, TradeSlug } from '@jobs/contracts';
import { and, asc, count, desc, eq, gt, ilike, inArray, or, type SQL, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { DB, type Database, type Tx } from '../../shared/database/database.module.js';
import { users } from '../identity/identity.schema.js';
import { districts, provinces } from '../locations/locations.schema.js';
import { media } from '../media/media.schema.js';
import { trades } from '../trades/trades.schema.js';
import { postImages, postTrades, posts } from './posts.schema.js';

type Executor = Database | Tx;

export type PostValues = {
  type: PostType;
  title: string;
  description: string;
  districtUbigeo: string;
  locationReference: string | null;
  workersNeeded: number | null;
  payAmount: number | null;
  payPeriod: PayPeriod;
  startDate: string | null;
  duration: PostDuration | null;
  contactMode: ContactMode;
};

export type PostFilters = {
  type?: PostType;
  tradeSlug?: string;
  districtUbigeo?: string;
  provinceCode?: string;
  authorId?: number;
  status?: PostStatus;
  /** Solo lo que se ve en el listado público: activo, vigente y de una cuenta activa. */
  visibleOnly?: boolean;
  /** Búsqueda (moderación): título, descripción, nombre o celular del autor. */
  q?: string;
};

const avatar = alias(media, 'avatar');

/** Activo, sin vencer y de una cuenta activa. */
export const isVisible = () => and(eq(posts.status, 'ACTIVE'), gt(posts.expiresAt, sql`now()`), eq(users.status, 'ACTIVE'));

const rowColumns = {
  id: posts.id,
  type: posts.type,
  title: posts.title,
  description: posts.description,
  districtUbigeo: posts.districtUbigeo,
  districtName: districts.name,
  provinceName: provinces.name,
  locationReference: posts.locationReference,
  workersNeeded: posts.workersNeeded,
  payAmount: posts.payAmount,
  payPeriod: posts.payPeriod,
  startDate: posts.startDate,
  duration: posts.duration,
  contactMode: posts.contactMode,
  status: posts.status,
  expiresAt: posts.expiresAt,
  isExpired: sql<boolean>`coalesce(${posts.expiresAt} <= now(), false)`,
  createdAt: posts.createdAt,
  updatedAt: posts.updatedAt,
  authorId: users.id,
  authorFirstName: users.firstName,
  authorLastName: users.lastName,
  authorHeadline: users.headline,
  authorPhone: users.phone,
  authorStatus: users.status,
  avatarPublicId: avatar.publicId,
  avatarWidth: avatar.width,
  avatarHeight: avatar.height,
};

export type PostRow = NonNullable<Awaited<ReturnType<PostsRepository['findById']>>>;

@Injectable()
export class PostsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.db.transaction(fn);
  }

  private base(tx: Executor) {
    return tx
      .select(rowColumns)
      .from(posts)
      .innerJoin(users, eq(users.id, posts.authorId))
      .innerJoin(districts, eq(districts.code, posts.districtUbigeo))
      .innerJoin(provinces, eq(provinces.code, districts.provinceCode))
      .leftJoin(avatar, eq(avatar.id, users.avatarMediaId));
  }

  private where(f: PostFilters): SQL | undefined {
    const conditions: (SQL | undefined)[] = [
      f.visibleOnly ? isVisible() : undefined,
      f.type ? eq(posts.type, f.type) : undefined,
      f.status ? eq(posts.status, f.status) : undefined,
      f.authorId ? eq(posts.authorId, f.authorId) : undefined,
      f.districtUbigeo ? eq(posts.districtUbigeo, f.districtUbigeo) : undefined,
      f.provinceCode ? eq(districts.provinceCode, f.provinceCode) : undefined,
      f.tradeSlug
        ? sql`exists (select 1 from ${postTrades} inner join ${trades} on ${trades.id} = ${postTrades.tradeId}
            where ${postTrades.postId} = ${posts.id} and ${trades.slug} = ${f.tradeSlug})`
        : undefined,
      f.q
        ? or(
            ilike(posts.title, f.q),
            ilike(posts.description, f.q),
            ilike(sql`${users.firstName} || ' ' || ${users.lastName}`, f.q),
            ilike(users.phone, f.q),
          )
        : undefined,
    ];
    return and(...conditions);
  }

  /** Página de avisos, los más nuevos primero. `q` ya viene como patrón ILIKE. */
  async list(filters: PostFilters, page: { limit: number; offset: number }, tx: Executor = this.db) {
    const where = this.where(filters);
    const [rows, [{ total }]] = await Promise.all([
      this.base(tx).where(where).orderBy(desc(posts.createdAt), desc(posts.id)).limit(page.limit).offset(page.offset),
      tx
        .select({ total: count() })
        .from(posts)
        .innerJoin(users, eq(users.id, posts.authorId))
        .innerJoin(districts, eq(districts.code, posts.districtUbigeo))
        .where(where),
    ]);
    return { rows, total };
  }

  async findById(id: number, tx: Executor = this.db) {
    const [row] = await this.base(tx).where(eq(posts.id, id)).limit(1);
    return row;
  }

  /** Oficios de cada aviso (en el orden del catálogo). */
  async tradesOf(postIds: number[], tx: Executor = this.db) {
    if (postIds.length === 0) return [];
    const rows = await tx
      .select({ postId: postTrades.postId, slug: trades.slug, name: trades.name })
      .from(postTrades)
      .innerJoin(trades, eq(trades.id, postTrades.tradeId))
      .where(inArray(postTrades.postId, postIds))
      .orderBy(asc(trades.sortOrder));
    return rows.map((r) => ({ ...r, slug: r.slug as TradeSlug }));
  }

  /** Fotos de cada aviso, en orden (la primera es la portada). */
  async imagesOf(postIds: number[], tx: Executor = this.db) {
    if (postIds.length === 0) return [];
    return tx
      .select({ postId: postImages.postId, publicId: media.publicId, width: media.width, height: media.height })
      .from(postImages)
      .innerJoin(media, eq(media.id, postImages.mediaId))
      .where(inArray(postImages.postId, postIds))
      .orderBy(asc(postImages.position));
  }

  /** Avisos que el usuario tiene abiertos (activos o pausados, vencidos incluidos). */
  async countOpen(authorId: number, tx: Executor = this.db): Promise<number> {
    const [row] = await tx
      .select({ total: count() })
      .from(posts)
      .where(and(eq(posts.authorId, authorId), inArray(posts.status, ['ACTIVE', 'PAUSED'])));
    return row.total;
  }

  async insert(authorId: number, values: PostValues, expiresAt: Date, tx: Executor): Promise<number> {
    const [row] = await tx
      .insert(posts)
      .values({ authorId, ...values, payAmount: values.payAmount?.toString() ?? null, expiresAt })
      .returning({ id: posts.id });
    return row.id;
  }

  /** Actualiza un aviso del autor; false si no existe o es de otro. */
  async update(authorId: number, id: number, values: PostValues, tx: Executor): Promise<boolean> {
    const rows = await tx
      .update(posts)
      .set({ ...values, payAmount: values.payAmount?.toString() ?? null })
      .where(and(eq(posts.id, id), eq(posts.authorId, authorId)))
      .returning({ id: posts.id });
    return rows.length > 0;
  }

  async setStatus(id: number, values: { status: PostStatus; expiresAt?: Date }, tx: Executor = this.db): Promise<void> {
    await tx.update(posts).set(values).where(eq(posts.id, id));
  }

  async delete(authorId: number, id: number, tx: Executor = this.db): Promise<boolean> {
    const rows = await tx
      .delete(posts)
      .where(and(eq(posts.id, id), eq(posts.authorId, authorId)))
      .returning({ id: posts.id });
    return rows.length > 0;
  }

  async replaceTrades(postId: number, tradeIds: number[], tx: Executor): Promise<void> {
    await tx.delete(postTrades).where(eq(postTrades.postId, postId));
    if (tradeIds.length) await tx.insert(postTrades).values(tradeIds.map((tradeId) => ({ postId, tradeId })));
  }

  async replaceImages(postId: number, mediaIds: number[], tx: Executor): Promise<void> {
    await tx.delete(postImages).where(eq(postImages.postId, postId));
    if (mediaIds.length) await tx.insert(postImages).values(mediaIds.map((mediaId, position) => ({ postId, mediaId, position })));
  }

  /** slug -> id de los oficios indicados. */
  async tradeIds(slugs: string[], tx: Executor = this.db): Promise<Map<string, number>> {
    if (slugs.length === 0) return new Map();
    const rows = await tx.select({ id: trades.id, slug: trades.slug }).from(trades).where(inArray(trades.slug, slugs));
    return new Map(rows.map((r) => [r.slug, r.id]));
  }

  /** El distrito existe y pertenece a una provincia habilitada. */
  async isActiveDistrict(code: string, tx: Executor = this.db): Promise<boolean> {
    const [row] = await tx
      .select({ code: districts.code })
      .from(districts)
      .innerJoin(provinces, eq(provinces.code, districts.provinceCode))
      .where(and(eq(districts.code, code), eq(provinces.isActive, true)))
      .limit(1);
    return !!row;
  }
}
