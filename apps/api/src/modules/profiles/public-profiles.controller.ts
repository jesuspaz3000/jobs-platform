import { Controller, Get, Header, HttpCode, Param, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { type ContactResponse, profileIdSchema, type PublicProfileResponse } from '@jobs/contracts';
import { CurrentAuth } from '../../shared/http/current-auth.decorator.js';
import { Public } from '../../shared/http/public.decorator.js';
import { CONTACT_LIMIT } from '../../shared/http/rate-limit.js';
import type { AuthContext } from '../../shared/http/request-context.js';
import { ProfilesService } from './profiles.service.js';

// Perfil público de un trabajador: lo que ve un cliente (link para compartir por WhatsApp).
@ApiTags('profile')
@Controller('profiles')
export class PublicProfilesController {
  constructor(private readonly profiles: ProfilesService) {}

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Perfil público de un usuario (oficios, tareas y trabajos con fotos)' })
  get(@Param('id', { schema: profileIdSchema }) id: number): Promise<PublicProfileResponse> {
    return this.profiles.getPublic(id);
  }

  @Post(':id/contact')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: CONTACT_LIMIT })
  @ApiCookieAuth()
  @ApiOperation({ summary: 'WhatsApp del perfil (con sesión; máximo diario por cuenta)' })
  contact(@CurrentAuth() auth: AuthContext, @Param('id', { schema: profileIdSchema }) id: number): Promise<ContactResponse> {
    return this.profiles.contact(id, auth.user.id);
  }
}
