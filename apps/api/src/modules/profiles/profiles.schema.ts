import { index, integer, pgTable, primaryKey, text, varchar } from 'drizzle-orm/pg-core';
import { fk, id, timestamps } from '../../shared/database/columns.js';
import { users } from '../identity/identity.schema.js';
import { districts } from '../locations/locations.schema.js';
import { media } from '../media/media.schema.js';
import { trades } from '../trades/trades.schema.js';

// ------------------------------------------------------------
// "Mis trabajos": obras que hizo el trabajador, con fotos. Es su CV sin papeles.
// (Los datos del perfil en sí están en `users` y sus oficios en `user_trades`.)
// ------------------------------------------------------------

export const portfolioItems = pgTable(
  'portfolio_items',
  {
    id: id(),
    userId: fk()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar({ length: 120 }).notNull(),
    description: text(),
    /** Oficio con el que hizo el trabajo (opcional). */
    tradeId: fk().references(() => trades.id, { onDelete: 'set null' }),
    districtUbigeo: varchar({ length: 6 }).references(() => districts.code),
    year: integer(),
    position: integer().notNull().default(0),
    ...timestamps,
  },
  (t) => [index('portfolio_items_user_idx').on(t.userId, t.position)],
);

export const portfolioImages = pgTable(
  'portfolio_images',
  {
    portfolioItemId: fk()
      .notNull()
      .references(() => portfolioItems.id, { onDelete: 'cascade' }),
    mediaId: fk()
      .notNull()
      .references(() => media.id, { onDelete: 'cascade' }),
    position: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.portfolioItemId, t.mediaId] }), index('portfolio_images_media_idx').on(t.mediaId)],
);
