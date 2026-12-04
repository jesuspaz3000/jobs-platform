import { Inject, Injectable } from '@nestjs/common';
import type { PayPeriod, TradeSlug } from '@jobs/contracts';
import { and, asc, count, desc, eq, gt, inArray, sql } from 'drizzle-orm';
import { DB, type Database, type Tx } from '../../shared/database/database.module.js';
import { users } from '../identity/identity.schema.js';
import { districts, provinces } from '../locations/locations.schema.js';
import { media } from '../media/media.schema.js';
import { posts } from '../posts/posts.schema.js';
import { trades, userTrades } from '../trades/trades.schema.js';
import { portfolioImages, portfolioItems } from './profiles.schema.js';

type Executor = Database | Tx;

export type PortfolioValues = {
  title: string;
  description: string | null;
  tradeId: number | null;
  districtUbigeo: string | null;
  year: number | null;
};

@Injectable()
export class ProfilesRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.db.transaction(fn);
  }

  /** Datos del perfil con su foto y el nombre del distrito. */
  async findProfile(userId: number, tx: Executor = this.db) {
    const [row] = await tx
      .select({
        firstName: users.firstName,
        lastName: users.lastName,
        phone: users.phone,
        headline: users.headline,
        bio: users.bio,
        districtUbigeo: users.districtUbigeo,
        districtName: districts.name,
        isAvailable: users.isAvailable,
        hasOwnTools: users.hasOwnTools,
        showWhatsapp: users.showWhatsapp,
        skills: users.skills,
        avatarPublicId: media.publicId,
        avatarWidth: media.width,
        avatarHeight: media.height,
        provinceName: provinces.name,
        status: users.status,
        lastLoginAt: users.lastLoginAt,
        createdAt: users.createdAt,
      })
      .from(users)
      .leftJoin(media, eq(media.id, users.avatarMediaId))
      .leftJoin(districts, eq(districts.code, users.districtUbigeo))
      .leftJoin(provinces, eq(provinces.code, districts.provinceCode))
      .where(eq(users.id, userId))
      .limit(1);
    return row;
  }

  /** Su aviso "Disponible" vigente más reciente. */
  async findAd(userId: number) {
    const [row] = await this.db
      .select({ id: posts.id, title: posts.title, payAmount: sql<string | null>`${posts.payAmount}`, payPeriod: posts.payPeriod })
      .from(posts)
      .where(and(eq(posts.authorId, userId), eq(posts.type, 'AVAILABLE'), eq(posts.status, 'ACTIVE'), gt(posts.expiresAt, sql`now()`)))
      .orderBy(desc(posts.createdAt), desc(posts.id))
      .limit(1);
    if (!row) return null;
    return { ...row, payAmount: row.payAmount === null ? null : Number(row.payAmount), payPeriod: row.payPeriod as PayPeriod };
  }

  async updateUser(userId: number, values: Partial<typeof users.$inferInsert>, tx: Executor = this.db): Promise<void> {
    await tx.update(users).set(values).where(eq(users.id, userId));
  }

  /** Oficios del perfil, primero los de más experiencia. */
  async findTrades(userId: number, tx: Executor = this.db) {
    const rows = await tx
      .select({ slug: trades.slug, name: trades.name, yearsExperience: userTrades.yearsExperience })
      .from(userTrades)
      .innerJoin(trades, eq(trades.id, userTrades.tradeId))
      .where(eq(userTrades.userId, userId))
      .orderBy(sql`${userTrades.yearsExperience} desc nulls last`, asc(trades.sortOrder));
    return rows.map((r) => ({ ...r, slug: r.slug as TradeSlug }));
  }

  /** slug -> id de los oficios indicados. */
  async tradeIds(slugs: string[], tx: Executor = this.db): Promise<Map<string, number>> {
    if (slugs.length === 0) return new Map();
    const rows = await tx.select({ id: trades.id, slug: trades.slug }).from(trades).where(inArray(trades.slug, slugs));
    return new Map(rows.map((r) => [r.slug, r.id]));
  }

  async replaceTrades(userId: number, items: { tradeId: number; yearsExperience: number | null }[], tx: Executor) {
    await tx.delete(userTrades).where(eq(userTrades.userId, userId));
    if (items.length) await tx.insert(userTrades).values(items.map((i) => ({ userId, ...i })));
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

  // ---------- Mis trabajos ----------

  async findPortfolio(userId: number, tx: Executor = this.db) {
    const items = await tx
      .select({
        id: portfolioItems.id,
        title: portfolioItems.title,
        description: portfolioItems.description,
        tradeSlug: trades.slug,
        districtUbigeo: portfolioItems.districtUbigeo,
        districtName: districts.name,
        year: portfolioItems.year,
      })
      .from(portfolioItems)
      .leftJoin(trades, eq(trades.id, portfolioItems.tradeId))
      .leftJoin(districts, eq(districts.code, portfolioItems.districtUbigeo))
      .where(eq(portfolioItems.userId, userId))
      .orderBy(asc(portfolioItems.position), desc(portfolioItems.id));
    if (items.length === 0) return [];

    const images = await tx
      .select({
        itemId: portfolioImages.portfolioItemId,
        publicId: media.publicId,
        width: media.width,
        height: media.height,
      })
      .from(portfolioImages)
      .innerJoin(media, eq(media.id, portfolioImages.mediaId))
      .where(
        inArray(
          portfolioImages.portfolioItemId,
          items.map((i) => i.id),
        ),
      )
      .orderBy(asc(portfolioImages.position));

    return items.map((item) => ({
      ...item,
      tradeSlug: item.tradeSlug as TradeSlug | null,
      images: images.filter((img) => img.itemId === item.id),
    }));
  }

  async countPortfolio(userId: number, tx: Executor = this.db): Promise<number> {
    const [row] = await tx.select({ total: count() }).from(portfolioItems).where(eq(portfolioItems.userId, userId));
    return row.total;
  }

  /** Nuevo trabajo al inicio de la lista (el más reciente primero). */
  async insertItem(userId: number, values: PortfolioValues, tx: Executor): Promise<number> {
    const [min] = await tx
      .select({ value: sql<number>`coalesce(min(${portfolioItems.position}), 0)` })
      .from(portfolioItems)
      .where(eq(portfolioItems.userId, userId));
    const [row] = await tx
      .insert(portfolioItems)
      .values({ userId, ...values, position: Number(min.value) - 1 })
      .returning({ id: portfolioItems.id });
    return row.id;
  }

  /** Actualiza un trabajo del usuario; false si no existe o es de otro. */
  async updateItem(userId: number, itemId: number, values: PortfolioValues, tx: Executor): Promise<boolean> {
    const rows = await tx
      .update(portfolioItems)
      .set(values)
      .where(and(eq(portfolioItems.id, itemId), eq(portfolioItems.userId, userId)))
      .returning({ id: portfolioItems.id });
    return rows.length > 0;
  }

  async deleteItem(userId: number, itemId: number, tx: Executor = this.db): Promise<boolean> {
    const rows = await tx
      .delete(portfolioItems)
      .where(and(eq(portfolioItems.id, itemId), eq(portfolioItems.userId, userId)))
      .returning({ id: portfolioItems.id });
    return rows.length > 0;
  }

  async replaceImages(itemId: number, mediaIds: number[], tx: Executor): Promise<void> {
    await tx.delete(portfolioImages).where(eq(portfolioImages.portfolioItemId, itemId));
    if (mediaIds.length) {
      await tx
        .insert(portfolioImages)
        .values(mediaIds.map((mediaId, position) => ({ portfolioItemId: itemId, mediaId, position })));
    }
  }
}
