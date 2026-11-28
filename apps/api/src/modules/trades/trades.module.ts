import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../shared/database/database.module.js';
import { TradesController } from './trades.controller.js';
import { TradesRepository } from './trades.repository.js';
import { TradesService } from './trades.service.js';

@Module({
  imports: [DatabaseModule],
  controllers: [TradesController],
  providers: [TradesRepository, TradesService],
  exports: [TradesService],
})
export class TradesModule {}
