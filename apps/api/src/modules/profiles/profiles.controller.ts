import { Body, Controller, Delete, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type MyProfileResponse,
  type PortfolioItemInput,
  portfolioItemIdSchema,
  portfolioItemSchema,
  type SetProfileTradesInput,
  setProfileTradesSchema,
  type UpdateProfileInput,
  updateProfileSchema,
} from '@jobs/contracts';
import { CurrentAuth } from '../../shared/http/current-auth.decorator.js';
import type { AuthContext } from '../../shared/http/request-context.js';
import { ProfilesService } from './profiles.service.js';

// Perfil de trabajo del usuario con sesión ("CV sin papeles") y sus trabajos con fotos.
@ApiTags('profile')
@ApiCookieAuth()
@Controller('me')
export class ProfilesController {
  constructor(private readonly profiles: ProfilesService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Mi perfil de trabajo' })
  get(@CurrentAuth() auth: AuthContext): Promise<MyProfileResponse> {
    return this.profiles.getMine(auth.user.id);
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Actualiza datos del perfil (solo los campos enviados)' })
  update(
    @CurrentAuth() auth: AuthContext,
    @Body({ schema: updateProfileSchema }) body: UpdateProfileInput,
  ): Promise<MyProfileResponse> {
    return this.profiles.update(auth.user.id, body);
  }

  @Put('profile/trades')
  @ApiOperation({ summary: 'Reemplaza los oficios del perfil (con sus años de experiencia)' })
  setTrades(
    @CurrentAuth() auth: AuthContext,
    @Body({ schema: setProfileTradesSchema }) body: SetProfileTradesInput,
  ): Promise<MyProfileResponse> {
    return this.profiles.setTrades(auth.user.id, body);
  }

  @Post('portfolio')
  @ApiOperation({ summary: 'Agrega un trabajo hecho (con fotos)' })
  addWork(
    @CurrentAuth() auth: AuthContext,
    @Body({ schema: portfolioItemSchema }) body: PortfolioItemInput,
  ): Promise<MyProfileResponse> {
    return this.profiles.addWork(auth.user.id, body);
  }

  @Put('portfolio/:id')
  @ApiOperation({ summary: 'Edita un trabajo' })
  updateWork(
    @CurrentAuth() auth: AuthContext,
    @Param('id', { schema: portfolioItemIdSchema }) id: number,
    @Body({ schema: portfolioItemSchema }) body: PortfolioItemInput,
  ): Promise<MyProfileResponse> {
    return this.profiles.updateWork(auth.user.id, id, body);
  }

  @Delete('portfolio/:id')
  @ApiOperation({ summary: 'Borra un trabajo' })
  deleteWork(
    @CurrentAuth() auth: AuthContext,
    @Param('id', { schema: portfolioItemIdSchema }) id: number,
  ): Promise<MyProfileResponse> {
    return this.profiles.deleteWork(auth.user.id, id);
  }
}
