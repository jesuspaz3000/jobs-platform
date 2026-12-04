import { BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import {
  type ContactResponse,
  MAX_PORTFOLIO_ITEMS,
  type MyProfileResponse,
  type PortfolioItemInput,
  type PublicProfileResponse,
  type SetProfileTradesInput,
  type UpdateProfileInput,
} from '@jobs/contracts';
import type { Tx } from '../../shared/database/database.module.js';
import { ContactsService } from '../contacts/index.js';
import { MediaService, toMediaResponse } from '../media/index.js';
import { ProfilesRepository, type PortfolioValues } from './profiles.repository.js';

const INVALID_DISTRICT = 'districtUbigeo: Elige un distrito de la lista';

// Perfil de trabajo del usuario con sesión. Cada operación devuelve el perfil completo:
// la web lo reemplaza tal cual (sin recalcular nada en el navegador).
@Injectable()
export class ProfilesService {
  constructor(
    private readonly repo: ProfilesRepository,
    private readonly media: MediaService,
    private readonly contacts: ContactsService,
  ) {}

  async getMine(userId: number): Promise<MyProfileResponse> {
    const data = await this.load(userId);
    if (!data) throw new UnauthorizedException('Sesión inválida o expirada');
    const { profile, avatar, trades, portfolio } = data;
    return {
      id: userId,
      firstName: profile.firstName,
      lastName: profile.lastName,
      phone: profile.phone,
      avatar,
      headline: profile.headline,
      bio: profile.bio,
      districtUbigeo: profile.districtUbigeo,
      districtName: profile.districtName,
      isAvailable: profile.isAvailable,
      hasOwnTools: profile.hasOwnTools,
      showWhatsapp: profile.showWhatsapp,
      skills: profile.skills,
      trades,
      portfolio,
    };
  }

  /** Perfil público. 404 si no existe, está suspendida o su dueño aún no ingresa (registro asistido). */
  async getPublic(userId: number): Promise<PublicProfileResponse> {
    const data = await this.load(userId);
    if (!data || data.profile.status !== 'ACTIVE' || !data.profile.lastLoginAt) throw new NotFoundException('Perfil no encontrado');
    const { profile, avatar, trades, portfolio } = data;
    const ad = await this.repo.findAd(userId);
    return {
      id: userId,
      firstName: profile.firstName,
      lastName: profile.lastName,
      avatar,
      headline: profile.headline,
      bio: profile.bio,
      districtName: profile.districtName,
      provinceName: profile.provinceName,
      isAvailable: profile.isAvailable,
      hasOwnTools: profile.hasOwnTools,
      hasWhatsapp: profile.showWhatsapp,
      skills: profile.skills,
      trades,
      portfolio,
      ad,
      memberSince: profile.createdAt.toISOString(),
    };
  }

  /** WhatsApp del perfil (con sesión). El número no viaja con el perfil público. */
  async contact(userId: number, viewerId: number): Promise<ContactResponse> {
    const profile = await this.repo.findProfile(userId);
    if (!profile || profile.status !== 'ACTIVE' || !profile.lastLoginAt) throw new NotFoundException('Perfil no encontrado');
    if (!profile.showWhatsapp) throw new ForbiddenException('Esta persona no muestra su WhatsApp.');
    await this.contacts.reveal(viewerId, userId, null);
    return { whatsappPhone: profile.phone };
  }

  private async load(userId: number) {
    const [profile, trades, portfolio] = await Promise.all([
      this.repo.findProfile(userId),
      this.repo.findTrades(userId),
      this.repo.findPortfolio(userId),
    ]);
    if (!profile) return null;
    const { avatarPublicId, avatarWidth, avatarHeight } = profile;
    return {
      profile,
      avatar: avatarPublicId ? toMediaResponse({ publicId: avatarPublicId, width: avatarWidth, height: avatarHeight }) : null,
      trades,
      portfolio: portfolio.map(({ images, ...item }) => ({ ...item, images: images.map(toMediaResponse) })),
    };
  }

  async update(userId: number, input: UpdateProfileInput): Promise<MyProfileResponse> {
    const { avatarId, ...values } = input;
    if (values.districtUbigeo && !(await this.repo.isActiveDistrict(values.districtUbigeo))) {
      throw new BadRequestException(INVALID_DISTRICT);
    }
    let avatarMediaId: number | null | undefined;
    if (avatarId !== undefined) {
      avatarMediaId = avatarId === null ? null : (await this.media.resolveOwned(userId, [avatarId]))[0].id;
    }
    if (Object.keys(values).length > 0 || avatarMediaId !== undefined) {
      await this.repo.updateUser(userId, { ...values, ...(avatarMediaId !== undefined && { avatarMediaId }) });
    }
    return this.getMine(userId);
  }

  async setTrades(userId: number, input: SetProfileTradesInput): Promise<MyProfileResponse> {
    await this.repo.transaction(async (tx) => {
      const ids = await this.repo.tradeIds(
        input.trades.map((t) => t.slug),
        tx,
      );
      await this.repo.replaceTrades(
        userId,
        input.trades.map((t) => ({ tradeId: ids.get(t.slug)!, yearsExperience: t.yearsExperience })),
        tx,
      );
    });
    return this.getMine(userId);
  }

  async addWork(userId: number, input: PortfolioItemInput): Promise<MyProfileResponse> {
    await this.repo.transaction(async (tx) => {
      if ((await this.repo.countPortfolio(userId, tx)) >= MAX_PORTFOLIO_ITEMS) {
        throw new BadRequestException(`Puedes tener hasta ${MAX_PORTFOLIO_ITEMS} trabajos. Borra uno para agregar otro.`);
      }
      const { values, mediaIds } = await this.prepareWork(userId, input, tx);
      const itemId = await this.repo.insertItem(userId, values, tx);
      await this.repo.replaceImages(itemId, mediaIds, tx);
    });
    return this.getMine(userId);
  }

  async updateWork(userId: number, itemId: number, input: PortfolioItemInput): Promise<MyProfileResponse> {
    await this.repo.transaction(async (tx) => {
      const { values, mediaIds } = await this.prepareWork(userId, input, tx);
      if (!(await this.repo.updateItem(userId, itemId, values, tx))) throw new NotFoundException('Trabajo no encontrado');
      await this.repo.replaceImages(itemId, mediaIds, tx);
    });
    return this.getMine(userId);
  }

  async deleteWork(userId: number, itemId: number): Promise<MyProfileResponse> {
    if (!(await this.repo.deleteItem(userId, itemId))) throw new NotFoundException('Trabajo no encontrado');
    return this.getMine(userId);
  }

  /** Valida distrito, oficio y fotos (todas del usuario) y arma los valores a guardar. */
  private async prepareWork(userId: number, input: PortfolioItemInput, tx: Tx) {
    if (input.districtUbigeo && !(await this.repo.isActiveDistrict(input.districtUbigeo, tx))) {
      throw new BadRequestException(INVALID_DISTRICT);
    }
    const tradeId = input.tradeSlug ? ((await this.repo.tradeIds([input.tradeSlug], tx)).get(input.tradeSlug) ?? null) : null;
    const images = await this.media.resolveOwned(userId, input.imageIds, tx);
    const values: PortfolioValues = {
      title: input.title,
      description: input.description,
      tradeId,
      districtUbigeo: input.districtUbigeo,
      year: input.year,
    };
    return { values, mediaIds: images.map((m) => m.id) };
  }
}
