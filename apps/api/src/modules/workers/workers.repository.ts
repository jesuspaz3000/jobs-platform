import { Inject, Injectable } from '@nestjs/common';
import { likePattern, type PayPeriod, type TradeSlug, type WorkerListQuery } from '@jobs/contracts';
import { and, asc, count, desc, eq, gt, inArray, isNotNull, or, type SQL, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { DB, type Database } from '../../shared/database/database.module.js';
import { contactReveals, postInterests } from '../contacts/contacts.schema.js';
import { users } from '../identity/identity.schema.js';
import { districts, provinces } from '../locations/locations.schema.js';
import { media } from '../media/media.schema.js';
import { postImages, posts, postTrades } from '../posts/posts.schema.js';
import { portfolioImages, portfolioItems } from '../profiles/profiles.schema.js';
import { trades, userTrades } from '../trades/trades.schema.js';

type Filters = Omit<WorkerListQuery, 'page' | 'pageSize'>;

const ALL: Filters = { q: undefined, sort: 'complete' };

const avatar = alias(media, 'avatar');
const adDistrict = alias(districts, 'ad_district');
const adProvince = alias(provinces, 'ad_province');

const isOpenAd = () => and(eq(posts.type, 'AVAILABLE'), eq(posts.status, 'ACTIVE'), gt(posts.expiresAt, sql`now()`));

/** Tiene un aviso "Disponible" vigente (que además cumple `extra`). */
const hasAd = (extra?: SQL) => sql`exists (select 1 from ${posts} where ${posts.authorId} = ${users.id} and ${and(isOpenAd(), extra)})`;

const hasTrade = (extra?: SQL) =>
  sql`exists (select 1 from ${userTrades} inner join ${trades} on ${trades.id} = ${userTrades.tradeId}
    where ${and(eq(userTrades.userId, users.id), extra)})`;

/** El aviso (fila `posts` de la consulta de afuera) ofrece un oficio que cumple `extra`. */
const offers = (extra?: SQL) =>
  sql`exists (select 1 from ${postTrades} inner join ${trades} on ${trades.id} = ${postTrades.tradeId}
    where ${and(eq(postTrades.postId, posts.id), extra)})`;

const hasPortfolio = () => sql`exists (select 1 from ${portfolioItems} where ${portfolioItems.userId} = ${users.id})`;

/** Sin tildes: "gasfiteria" encuentra "Gasfitería". */
const ACCENTS = ['áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN'] as const;
const plain = (value: string) => value.replace(/[áéíóúüñ]/gi, (c) => ACCENTS[1][ACCENTS[0].indexOf(c)] ?? c);
const matches = (column: SQL | typeof users.headline | typeof posts.title | typeof trades.name, pattern: string) =>
  sql`translate(${column}, ${ACCENTS[0]}, ${ACCENTS[1]}) ilike ${pattern}`;

@Injectable()
export class WorkersRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  /** Oficio o grupo pedido (dentro de una subconsulta que ya une `trades`). */
  private tradeCondition(f: Filters): SQL | undefined {
    if (f.trade) return eq(trades.slug, f.trade);
    return f.group ? eq(trades.group, f.group) : undefined;
  }

  private pattern(f: Filters): string | null {
    return f.q ? plain(likePattern(f.q)) : null;
  }

  /** Se busca en la persona, tenga o no aviso: su nombre y lo que sabe hacer. */
  private personMatches(pattern: string) {
    return or(
      matches(sql`${users.firstName} || ' ' || ${users.lastName}`, pattern),
      matches(sql`array_to_string(${users.skills}, ', ')`, pattern),
    );
  }

  /** Avisos (de una fila de `users`) que cumplen los filtros: todos en el mismo aviso. */
  private adCondition(f: Filters): SQL | undefined {
    const trade = this.tradeCondition(f);
    const pattern = this.pattern(f);
    return and(
      // Los años están en el perfil: cuentan los del oficio que ofrece.
      f.years
        ? offers(
            and(
              trade,
              sql`exists (select 1 from ${userTrades} where ${userTrades.userId} = ${posts.authorId}
                and ${userTrades.tradeId} = ${postTrades.tradeId} and ${userTrades.yearsExperience} >= ${f.years})`,
            ),
          )
        : trade && offers(trade),
      f.district
        ? eq(posts.districtUbigeo, f.district)
        : f.province
          ? sql`${posts.districtUbigeo} in (select ${adDistrict.code} from ${districts} ${sql.identifier('ad_district')}
              where ${adDistrict.provinceCode} = ${f.province})`
          : undefined,
      pattern ? or(matches(posts.title, pattern), offers(matches(trades.name, pattern)), this.personMatches(pattern)) : undefined,
    );
  }

  /** Sin aviso: se ofrece con su perfil. */
  private profileCondition(f: Filters): SQL | undefined {
    const trade = this.tradeCondition(f);
    const pattern = this.pattern(f);
    return and(
      eq(users.isAvailable, true),
      sql`not ${hasAd()}`,
      hasTrade(and(trade, f.years ? sql`${userTrades.yearsExperience} >= ${f.years}` : undefined)),
      f.district ? eq(users.districtUbigeo, f.district) : f.province ? eq(districts.provinceCode, f.province) : undefined,
      pattern ? or(this.personMatches(pattern), matches(users.headline, pattern), hasTrade(matches(trades.name, pattern))) : undefined,
    );
  }

  private where(f: Filters): SQL | undefined {
    return and(
      // Cuenta activa y que ya ingresó (registro asistido: su perfil no es público hasta entonces).
      eq(users.status, 'ACTIVE'),
      isNotNull(users.lastLoginAt),
      f.ad ? hasAd(this.adCondition(f)) : or(hasAd(this.adCondition(f)), this.profileCondition(f)),
      f.tools ? eq(users.hasOwnTools, true) : undefined,
      f.photos ? hasPortfolio() : undefined,
    );
  }

  private orderBy(f: Filters): SQL[] {
    const last = desc(users.id);
    if (f.sort === 'recent') return [desc(users.createdAt), last];
    if (f.sort === 'experience') {
      return [
        sql`(select max(${userTrades.yearsExperience}) from ${userTrades} inner join ${trades} on ${trades.id} = ${userTrades.tradeId}
          where ${and(eq(userTrades.userId, users.id), this.tradeCondition(f), or(sql`not ${hasAd()}`, hasAd(sql`exists (select 1 from ${postTrades} where ${postTrades.postId} = ${posts.id} and ${postTrades.tradeId} = ${userTrades.tradeId})`)))}) desc nulls last`,
        last,
      ];
    }
    // Más completo: los mismos pasos del perfil, y las fotos de trabajos valen doble.
    return [
      sql`((${users.avatarMediaId} is not null)::int + (cardinality(${users.skills}) >= 3)::int + (${users.districtUbigeo} is not null)::int
        + (${users.headline} is not null)::int + ${hasTrade()}::int + 2 * ${hasPortfolio()}::int) desc`,
      last,
    ];
  }

  async list(filters: Filters, page: { limit: number; offset: number }) {
    const where = this.where(filters);
    const [rows, [{ total }]] = await Promise.all([
      this.db
        .select({
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          headline: users.headline,
          hasOwnTools: users.hasOwnTools,
          skills: users.skills,
          districtName: districts.name,
          provinceName: provinces.name,
          avatarPublicId: avatar.publicId,
          avatarWidth: avatar.width,
          avatarHeight: avatar.height,
        })
        .from(users)
        .leftJoin(districts, eq(districts.code, users.districtUbigeo))
        .leftJoin(provinces, eq(provinces.code, districts.provinceCode))
        .leftJoin(avatar, eq(avatar.id, users.avatarMediaId))
        .where(where)
        .orderBy(...this.orderBy(filters))
        .limit(page.limit)
        .offset(page.offset),
      this.db.select({ total: count() }).from(users).leftJoin(districts, eq(districts.code, users.districtUbigeo)).where(where),
    ]);
    return { rows, total };
  }

  /** Personas del directorio que ofrecen cada oficio (la misma regla que el listado). */
  async availableByTrade(slugs: readonly TradeSlug[]): Promise<Map<TradeSlug, number>> {
    const totals = await Promise.all(
      slugs.map(async (trade) => {
        const [row] = await this.db
          .select({ total: count() })
          .from(users)
          .leftJoin(districts, eq(districts.code, users.districtUbigeo))
          .where(this.where({ ...ALL, trade }));
        return [trade, row.total] as const;
      }),
    );
    return new Map(totals);
  }

  /** Avisos "Se necesita" vigentes y personas que piden, por oficio. */
  async hiringByTrade() {
    return this.db
      .select({
        slug: trades.slug,
        openPosts: count(),
        peopleNeeded: sql<number>`coalesce(sum(coalesce(${posts.workersNeeded}, 1)), 0)::int`,
      })
      .from(postTrades)
      .innerJoin(trades, eq(trades.id, postTrades.tradeId))
      .innerJoin(posts, eq(posts.id, postTrades.postId))
      .innerJoin(users, eq(users.id, posts.authorId))
      .where(and(eq(posts.type, 'HIRING'), eq(posts.status, 'ACTIVE'), gt(posts.expiresAt, sql`now()`), eq(users.status, 'ACTIVE')))
      .groupBy(trades.slug);
  }

  /** Personas con el oficio en su perfil (cuentas activas que ya ingresaron). */
  async profilesByTrade() {
    return this.db
      .select({ slug: trades.slug, total: count() })
      .from(userTrades)
      .innerJoin(trades, eq(trades.id, userTrades.tradeId))
      .innerJoin(users, eq(users.id, userTrades.userId))
      .where(and(eq(users.status, 'ACTIVE'), isNotNull(users.lastLoginAt)))
      .groupBy(trades.slug);
  }

  /** WhatsApp pedidos y "Me interesa" en avisos de cada oficio desde `since`. */
  async contactsByTrade(since: Date) {
    const [reveals, interests] = await Promise.all([
      this.db
        .select({ slug: trades.slug, total: count() })
        .from(contactReveals)
        .innerJoin(postTrades, eq(postTrades.postId, contactReveals.postId))
        .innerJoin(trades, eq(trades.id, postTrades.tradeId))
        .where(gt(contactReveals.lastAt, since))
        .groupBy(trades.slug),
      this.db
        .select({ slug: trades.slug, total: count() })
        .from(postInterests)
        .innerJoin(postTrades, eq(postTrades.postId, postInterests.postId))
        .innerJoin(trades, eq(trades.id, postTrades.tradeId))
        .where(gt(postInterests.createdAt, since))
        .groupBy(trades.slug),
    ]);
    return [...reveals, ...interests];
  }

  // ---------- Inicio del panel ----------

  async overviewUsers(newSince: Date) {
    const [row] = await this.db
      .select({
        total: count(),
        newThisWeek: sql<number>`(count(*) filter (where ${gt(users.createdAt, newSince)}))::int`,
        pendingFirstLogin: sql<number>`(count(*) filter (where ${users.lastLoginAt} is null))::int`,
        suspended: sql<number>`(count(*) filter (where ${eq(users.status, 'SUSPENDED')}))::int`,
      })
      .from(users);
    return row;
  }

  /** Avisos vigentes por tipo (de cuentas activas, como en el listado) y dados de baja. */
  async overviewPosts() {
    const open = and(eq(posts.status, 'ACTIVE'), gt(posts.expiresAt, sql`now()`), eq(users.status, 'ACTIVE'));
    const [row] = await this.db
      .select({
        hiring: sql<number>`(count(*) filter (where ${and(open, eq(posts.type, 'HIRING'))}))::int`,
        peopleNeeded: sql<number>`coalesce(sum(coalesce(${posts.workersNeeded}, 1)) filter (where ${and(open, eq(posts.type, 'HIRING'))}), 0)::int`,
        available: sql<number>`(count(*) filter (where ${and(open, eq(posts.type, 'AVAILABLE'))}))::int`,
        hidden: sql<number>`(count(*) filter (where ${eq(posts.status, 'HIDDEN')}))::int`,
      })
      .from(posts)
      .innerJoin(users, eq(users.id, posts.authorId));
    return row;
  }

  /** Personas en el directorio (la misma regla que el listado, sin filtros). */
  async overviewWorkers() {
    const [row] = await this.db
      .select({ total: count() })
      .from(users)
      .leftJoin(districts, eq(districts.code, users.districtUbigeo))
      .where(this.where(ALL));
    return row.total;
  }

  /** WhatsApp pedidos (desde avisos o perfiles) y "Me interesa" desde `since`. */
  async overviewContacts(since: Date) {
    const [[reveals], [interests]] = await Promise.all([
      this.db.select({ total: count() }).from(contactReveals).where(gt(contactReveals.lastAt, since)),
      this.db.select({ total: count() }).from(postInterests).where(gt(postInterests.createdAt, since)),
    ]);
    return reveals.total + interests.total;
  }

  async recentPosts(limit: number) {
    return this.db
      .select({
        id: posts.id,
        title: posts.title,
        type: posts.type,
        status: posts.status,
        firstName: users.firstName,
        lastName: users.lastName,
        districtName: districts.name,
        createdAt: posts.createdAt,
      })
      .from(posts)
      .innerJoin(users, eq(users.id, posts.authorId))
      .innerJoin(districts, eq(districts.code, posts.districtUbigeo))
      .orderBy(desc(posts.id))
      .limit(limit);
  }

  async recentUsers(limit: number) {
    return this.db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        role: users.role,
        status: users.status,
        createdAt: users.createdAt,
        lastLoginAt: users.lastLoginAt,
      })
      .from(users)
      .orderBy(desc(users.id))
      .limit(limit);
  }

  async tradesOf(userIds: number[]) {
    const rows = await this.db
      .select({ userId: userTrades.userId, slug: trades.slug, name: trades.name, yearsExperience: userTrades.yearsExperience })
      .from(userTrades)
      .innerJoin(trades, eq(trades.id, userTrades.tradeId))
      .where(inArray(userTrades.userId, userIds))
      .orderBy(sql`${userTrades.yearsExperience} desc nulls last`, asc(trades.sortOrder));
    return rows.map((r) => ({ ...r, slug: r.slug as TradeSlug }));
  }

  /** Aviso "Disponible" de cada persona: el más reciente de los que cumplen los filtros. */
  async adsOf(userIds: number[], filters: Filters) {
    const rows = await this.db
      .selectDistinctOn([posts.authorId], {
        userId: posts.authorId,
        id: posts.id,
        title: posts.title,
        payAmount: sql<string | null>`${posts.payAmount}`,
        payPeriod: posts.payPeriod,
        districtName: adDistrict.name,
        provinceName: adProvince.name,
      })
      .from(posts)
      .innerJoin(adDistrict, eq(adDistrict.code, posts.districtUbigeo))
      .innerJoin(adProvince, eq(adProvince.code, adDistrict.provinceCode))
      .innerJoin(users, eq(users.id, posts.authorId))
      .where(and(inArray(posts.authorId, userIds), isOpenAd(), this.adCondition(filters)))
      .orderBy(posts.authorId, desc(posts.createdAt), desc(posts.id));
    return rows.map((r) => ({
      ...r,
      payAmount: r.payAmount === null ? null : Number(r.payAmount),
      payPeriod: r.payPeriod as PayPeriod,
    }));
  }

  async adTradesOf(postIds: number[]) {
    if (postIds.length === 0) return [];
    const rows = await this.db
      .select({ postId: postTrades.postId, slug: trades.slug, name: trades.name })
      .from(postTrades)
      .innerJoin(trades, eq(trades.id, postTrades.tradeId))
      .where(inArray(postTrades.postId, postIds))
      .orderBy(asc(trades.sortOrder));
    return rows.map((r) => ({ ...r, slug: r.slug as TradeSlug }));
  }

  async adImagesOf(postIds: number[]) {
    if (postIds.length === 0) return [];
    return this.db
      .select({ postId: postImages.postId, publicId: media.publicId, width: media.width, height: media.height })
      .from(postImages)
      .innerJoin(media, eq(media.id, postImages.mediaId))
      .where(inArray(postImages.postId, postIds))
      .orderBy(asc(postImages.position));
  }

  /** Fotos de sus trabajos, en el orden del perfil. */
  workImagesOf(userIds: number[]) {
    return (
      this.db
        .select({
          userId: portfolioItems.userId,
          itemId: portfolioItems.id,
          tradeSlug: trades.slug,
          publicId: media.publicId,
          width: media.width,
          height: media.height,
        })
        .from(portfolioItems)
        .innerJoin(portfolioImages, eq(portfolioImages.portfolioItemId, portfolioItems.id))
        .innerJoin(media, eq(media.id, portfolioImages.mediaId))
        .leftJoin(trades, eq(trades.id, portfolioItems.tradeId))
        .where(inArray(portfolioItems.userId, userIds))
        // Primero la portada de cada trabajo: tres fotos de tres obras dicen más que tres de una.
        .orderBy(asc(portfolioImages.position), asc(portfolioItems.position), desc(portfolioItems.id))
    );
  }
}
