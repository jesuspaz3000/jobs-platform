import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../shared/database/database.module.js';
import { WorkersController } from './workers.controller.js';
import { WorkersRepository } from './workers.repository.js';
import { WorkersService } from './workers.service.js';

@Module({
  imports: [DatabaseModule],
  controllers: [WorkersController],
  providers: [WorkersRepository, WorkersService],
})
export class WorkersModule {}
