import { Injectable } from '@nestjs/common';
import type { TradeResponse } from '@jobs/contracts';
import { TradesRepository } from './trades.repository.js';

@Injectable()
export class TradesService {
  constructor(private readonly repository: TradesRepository) {}

  list(): Promise<TradeResponse[]> {
    return this.repository.findAll();
  }
}
