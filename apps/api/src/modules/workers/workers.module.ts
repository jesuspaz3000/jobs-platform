import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../shared/database/database.module.js';
import { AdminOverviewController } from './admin-overview.controller.js';
import { AdminTradesController } from './admin-trades.controller.js';
import { WorkersController } from './workers.controller.js';
import { WorkersRepository } from './workers.repository.js';
import { WorkersService } from './workers.service.js';

@Module({
  imports: [DatabaseModule],
  controllers: [WorkersController, AdminTradesController, AdminOverviewController],
  providers: [WorkersRepository, WorkersService],
})
export class WorkersModule {}
