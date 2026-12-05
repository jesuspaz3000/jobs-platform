import { Injectable } from '@nestjs/common';
import {
  type AdminOverview,
  type AdminTradeStatsQuery,
  adminTradeStatsQuerySchema,
  type AdminTradeStatsResponse,
  type AdminTradeStatsRow,
  tradeBalance,
  tradeGap,
  TRADE_STATS_DAYS,
  TRADES,
  OVERVIEW_NEW_DAYS,
  OVERVIEW_RECENT,
  paginated,
  type PostStatus,
  type PostType,
  relevantSkills,
  type TradeSlug,
  type UserRole,
  type UserStatus,
  WORKER_CARD_IMAGES,
  WORKER_CARD_SKILLS,
  type WorkerListQuery,
  type WorkerListResponse,
  type WorkerSummary,
} from '@jobs/contracts';
import { toMediaResponse } from '../media/index.js';
import { WorkersRepository } from './workers.repository.js';

// Directorio de trabajadores: cada persona con su aviso "Disponible" o, si no tiene, con su perfil, sin datos de la cuenta.
/** Minúsculas y sin tildes, para buscar. */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

@Injectable()
export class WorkersService {
  constructor(private readonly repo: WorkersRepository) {}

  /** Inicio del panel: cifras de la plataforma y lo último que pasó. */
  async overview(): Promise<AdminOverview> {
    const day = 24 * 60 * 60 * 1000;
    const [users, posts, workersAvailable, contacts, trades, recentPosts, recentUsers] = await Promise.all([
      this.repo.overviewUsers(new Date(Date.now() - OVERVIEW_NEW_DAYS * day)),
      this.repo.overviewPosts(),
      this.repo.overviewWorkers(),
      this.repo.overviewContacts(new Date(Date.now() - TRADE_STATS_DAYS * day)),
      this.tradeStats(adminTradeStatsQuerySchema.parse({ pageSize: 1 })),
      this.repo.recentPosts(OVERVIEW_RECENT),
      this.repo.recentUsers(OVERVIEW_RECENT),
    ]);
    return {
      users,
      posts,
      workersAvailable,
      contacts,
      shortage: trades.shortage.slice(0, OVERVIEW_RECENT),
      recentPosts: recentPosts.map(({ firstName, lastName, createdAt, ...p }) => ({
        ...p,
        type: p.type as PostType,
        status: p.status as PostStatus,
        authorName: `${firstName} ${lastName}`,
        createdAt: createdAt.toISOString(),
      })),
      recentUsers: recentUsers.map((u) => ({
        ...u,
        role: u.role as UserRole,
        status: u.status as UserStatus,
        createdAt: u.createdAt.toISOString(),
        lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
      })),
    };
  }

  async tradeStats(query: AdminTradeStatsQuery): Promise<AdminTradeStatsResponse> {
    const since = new Date(Date.now() - TRADE_STATS_DAYS * 24 * 60 * 60 * 1000);
    const [available, hiring, profiles, contacts] = await Promise.all([
      this.repo.availableByTrade(TRADES.map((t) => t.slug)),
      this.repo.hiringByTrade(),
      this.repo.profilesByTrade(),
      this.repo.contactsByTrade(since),
    ]);
    const all = TRADES.map((t): AdminTradeStatsRow => {
      const demand = hiring.find((h) => h.slug === t.slug);
      return {
        slug: t.slug,
        name: t.name,
        group: t.group,
        openPosts: demand?.openPosts ?? 0,
        peopleNeeded: demand?.peopleNeeded ?? 0,
        available: available.get(t.slug) ?? 0,
        profiles: profiles.find((p) => p.slug === t.slug)?.total ?? 0,
        contacts: contacts.filter((c) => c.slug === t.slug).reduce((sum, c) => sum + c.total, 0),
      };
    });

    const shortage = all
      .filter((r) => tradeBalance(r) === 'SHORTAGE')
      .map((r) => ({ slug: r.slug, name: r.name, gap: tradeGap(r) }))
      .sort((a, b) => b.gap - a.gap);
    const q = query.q && plain(query.q);
    const value = (r: AdminTradeStatsRow) => (query.sort === 'gap' ? tradeGap(r) : query.sort === 'name' ? 0 : r[query.sort]);
    const rows = all
      .filter((r) => (!q || plain(r.name).includes(q)) && (!query.group || r.group === query.group))
      .filter((r) => !query.balance || tradeBalance(r) === query.balance)
      // Empates (y "Nombre"): el más pedido primero y luego por nombre.
      .sort(
        (a, b) =>
          value(b) - value(a) || (query.sort === 'name' ? 0 : b.peopleNeeded - a.peopleNeeded) || a.name.localeCompare(b.name, 'es'),
      );
    const start = (query.page - 1) * query.pageSize;
    return { ...paginated(rows.slice(start, start + query.pageSize), rows.length, query), shortage };
  }

  async list(query: WorkerListQuery): Promise<WorkerListResponse> {
    const { page, pageSize, ...filters } = query;
    const { rows, total } = await this.repo.list(filters, { limit: pageSize, offset: (page - 1) * pageSize });
    if (rows.length === 0) return paginated<WorkerSummary>([], total, query);

    const ids = rows.map((r) => r.id);
    const [trades, ads, works] = await Promise.all([this.repo.tradesOf(ids), this.repo.adsOf(ids, filters), this.repo.workImagesOf(ids)]);
    const adIds = ads.map((a) => a.id);
    const [adTrades, adImages] = await Promise.all([this.repo.adTradesOf(adIds), this.repo.adImagesOf(adIds)]);

    const items = rows.map((row): WorkerSummary => {
      const ad = ads.find((a) => a.userId === row.id);
      // Con aviso, la tarjeta es lo que ofrece ahí; sin aviso, su perfil. No se mezclan oficios.
      const ownTrades = trades.filter((t) => t.userId === row.id);
      const offered = ad
        ? adTrades
            .filter((t) => t.postId === ad.id)
            .map(({ slug, name }) => ({ slug, name, yearsExperience: ownTrades.find((o) => o.slug === slug)?.yearsExperience ?? null }))
        : ownTrades.map(({ slug, name, yearsExperience }) => ({ slug, name, yearsExperience }));
      const slugs = offered.map((t) => t.slug);
      const ownWorks = works.filter((w) => w.userId === row.id && (!w.tradeSlug || slugs.includes(w.tradeSlug as TradeSlug)));
      const skills = relevantSkills(row.skills, slugs);
      const adPhotos = adImages.filter((i) => i.postId === ad?.id);
      const images = adPhotos.length ? adPhotos : ownWorks;
      return {
        id: row.id,
        firstName: row.firstName,
        lastName: row.lastName,
        avatar: row.avatarPublicId
          ? toMediaResponse({ publicId: row.avatarPublicId, width: row.avatarWidth, height: row.avatarHeight })
          : null,
        headline: ad ? ad.title : row.headline,
        districtName: ad ? ad.districtName : row.districtName,
        provinceName: ad ? ad.provinceName : row.provinceName,
        hasOwnTools: row.hasOwnTools,
        trades: offered,
        skills: skills.slice(0, WORKER_CARD_SKILLS),
        skillsCount: skills.length,
        images: images.slice(0, WORKER_CARD_IMAGES).map(toMediaResponse),
        worksCount: new Set(ownWorks.map((w) => w.itemId)).size,
        ad: ad ? { id: ad.id, title: ad.title, payAmount: ad.payAmount, payPeriod: ad.payPeriod } : null,
      };
    });
    return paginated(items, total, query);
  }
}
