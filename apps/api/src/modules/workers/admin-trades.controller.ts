import { Controller, Get, Header, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { type AdminTradeStatsQuery, adminTradeStatsQuerySchema, type AdminTradeStatsResponse } from '@jobs/contracts';
import { Roles } from '../../shared/http/roles.decorator.js';
import { WorkersService } from './workers.service.js';

// Oferta y demanda por oficio (solo lectura). Los oficios en sí son fijos: se agregan con una migración
// y en TRADES de @jobs/contracts (de ahí salen la validación, los íconos y las tareas sugeridas).
@ApiTags('admin')
@ApiCookieAuth()
@Roles('ADMIN', 'MODERATOR')
@Controller('admin/trades')
export class AdminTradesController {
  constructor(private readonly workers: WorkersService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Oferta y demanda por oficio (?q=&group=&balance=&sort=&page=&pageSize=)' })
  stats(@Query({ schema: adminTradeStatsQuerySchema }) query: AdminTradeStatsQuery): Promise<AdminTradeStatsResponse> {
    return this.workers.tradeStats(query);
  }
}
