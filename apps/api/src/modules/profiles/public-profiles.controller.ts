import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { profileIdSchema, type PublicProfileResponse } from '@jobs/contracts';
import { Public } from '../../shared/http/public.decorator.js';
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
}
