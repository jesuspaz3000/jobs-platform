import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { type WorkerListQuery, workerListQuerySchema, type WorkerListResponse } from '@jobs/contracts';
import { Public } from '../../shared/http/public.decorator.js';
import { WorkersService } from './workers.service.js';

// Directorio público de trabajadores disponibles (sin celulares ni datos de la cuenta).
@ApiTags('workers')
@Controller('workers')
export class WorkersController {
  constructor(private readonly workers: WorkersService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Trabajadores disponibles (?q=&group=&trade=&district=&province=&years=&tools=1&photos=1&ad=1&sort=&page=)' })
  list(@Query({ schema: workerListQuerySchema }) query: WorkerListQuery): Promise<WorkerListResponse> {
    return this.workers.list(query);
  }
}
