import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';
import { DB, type Database, type Tx } from '../../shared/database/database.module.js';
import { media } from './media.schema.js';

type Executor = Database | Tx;
export type MediaRow = typeof media.$inferSelect;

@Injectable()
export class MediaRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async findByPublicId(publicId: string, tx: Executor = this.db): Promise<MediaRow | undefined> {
    const [row] = await tx.select().from(media).where(eq(media.publicId, publicId)).limit(1);
    return row;
  }

  /** Misma foto ya subida por el usuario (evita duplicados). */
  async findByChecksum(ownerId: number, checksum: string, tx: Executor = this.db): Promise<MediaRow | undefined> {
    const [row] = await tx
      .select()
      .from(media)
      .where(and(eq(media.ownerId, ownerId), eq(media.checksumSha256, checksum)))
      .limit(1);
    return row;
  }

  /** Inserta; si otra subida simultánea del mismo archivo ganó, devuelve undefined. */
  async insert(values: typeof media.$inferInsert, tx: Executor = this.db): Promise<MediaRow | undefined> {
    const [row] = await tx.insert(media).values(values).onConflictDoNothing().returning();
    return row;
  }

  /** De los ids públicos indicados, los que son del usuario. */
  findOwned(ownerId: number, publicIds: string[], tx: Executor = this.db): Promise<MediaRow[]> {
    if (publicIds.length === 0) return Promise.resolve([]);
    return tx
      .select()
      .from(media)
      .where(and(eq(media.ownerId, ownerId), inArray(media.publicId, publicIds)));
  }
}
