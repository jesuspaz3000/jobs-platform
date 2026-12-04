import { Injectable } from '@nestjs/common';
import {
  paginated,
  relevantSkills,
  type TradeSlug,
  WORKER_CARD_IMAGES,
  WORKER_CARD_SKILLS,
  type WorkerListQuery,
  type WorkerListResponse,
  type WorkerSummary,
} from '@jobs/contracts';
import { toMediaResponse } from '../media/index.js';
import { WorkersRepository } from './workers.repository.js';

// Directorio de trabajadores: cada persona con su aviso "Disponible" o, si no tiene, con su perfil, sin datos de la cuenta.
@Injectable()
export class WorkersService {
  constructor(private readonly repo: WorkersRepository) {}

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
