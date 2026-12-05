import { Controller, Get, Header } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AdminOverview } from '@jobs/contracts';
import { Roles } from '../../shared/http/roles.decorator.js';
import { WorkersService } from './workers.service.js';

// Inicio del panel: cifras de usuarios, avisos, directorio y contactos, más lo último que pasó.
@ApiTags('admin')
@ApiCookieAuth()
@Roles('ADMIN', 'MODERATOR')
@Controller('admin/overview')
export class AdminOverviewController {
  constructor(private readonly workers: WorkersService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Resumen de la plataforma para el inicio del panel' })
  overview(): Promise<AdminOverview> {
    return this.workers.overview();
  }
}
