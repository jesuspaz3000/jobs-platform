import { sql } from 'drizzle-orm';
import { index, integer, pgTable, uniqueIndex, varchar } from 'drizzle-orm/pg-core';
import { fk, id, tsz } from '../../shared/database/columns.js';
import { users } from '../identity/identity.schema.js';
import { posts } from '../posts/posts.schema.js';

// ------------------------------------------------------------
// Notificaciones dentro de la cuenta (campana). Tipos y reglas en NOTIFICATION_TYPES de @jobs/contracts.
// Una sin leer por persona, aviso y tipo: los interesados nuevos suman `count` en vez de crear otra fila.
// ------------------------------------------------------------

export const notifications = pgTable(
  'notifications',
  {
    id: id(),
    userId: fk()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: varchar({ length: 30 }).notNull(), // NEW_INTERESTS | POST_FILLED
    postId: fk().references(() => posts.id, { onDelete: 'cascade' }),
    count: integer().notNull().default(1),
    readAt: tsz(),
    createdAt: tsz().notNull().defaultNow(),
    /** Solo cambia con un interesado más (no al leerla): ordena la lista. */
    updatedAt: tsz().notNull().defaultNow(),
  },
  (t) => [
    index('notifications_user_idx').on(t.userId, t.updatedAt),
    uniqueIndex('notifications_unread_once')
      .on(t.userId, t.postId, t.type)
      .where(sql`read_at is null`),
  ],
);
