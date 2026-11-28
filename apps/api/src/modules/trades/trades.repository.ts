import { Inject, Injectable } from '@nestjs/common';
import type { TradeGroup, TradeResponse } from '@jobs/contracts';
import { asc } from 'drizzle-orm';
import { DB, type Database } from '../../shared/database/database.module.js';
import { trades } from './trades.schema.js';

@Injectable()
export class TradesRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async findAll(): Promise<TradeResponse[]> {
    const rows = await this.db
      .select({ id: trades.id, slug: trades.slug, name: trades.name, group: trades.group })
      .from(trades)
      .orderBy(asc(trades.sortOrder), asc(trades.name));
    return rows.map((r) => ({ ...r, group: r.group as TradeGroup }));
  }
}
