import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { TradeResponse } from '@jobs/contracts';
import { Public } from '../../shared/http/public.decorator.js';
import { TradesService } from './trades.service.js';

@ApiTags('trades')
@Controller('trades')
export class TradesController {
  constructor(private readonly trades: TradesService) {}

  /** Catálogo de oficios (filtros del listado, formulario de avisos y perfil). */
  @Public()
  @Get()
  @ApiOperation({ summary: 'Lista los oficios / especialidades de construcción' })
  list(): Promise<TradeResponse[]> {
    return this.trades.list();
  }
}
