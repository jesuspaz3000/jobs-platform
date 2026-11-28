import { index, integer, pgTable, primaryKey, varchar } from 'drizzle-orm/pg-core';
import { fk, id, timestamps } from '../../shared/database/columns.js';
import { users } from '../identity/identity.schema.js';

// ------------------------------------------------------------
// Oficios / especialidades (catálogo). Se siembra en la migración 0001_seed_trades.sql
// con la lista TRADES de @jobs/contracts.
// ------------------------------------------------------------

export const trades = pgTable('trades', {
  id: id(),
  slug: varchar({ length: 60 }).notNull().unique(),
  name: varchar({ length: 100 }).notNull(),
  group: varchar({ length: 20 }).notNull(), // OBRA | ESPECIALIDAD | PROFESIONAL
  sortOrder: integer().notNull().default(0),
  ...timestamps,
});

/** Oficios que declara un usuario en su perfil (ej.: operario + fierrero). */
export const userTrades = pgTable(
  'user_trades',
  {
    userId: fk()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tradeId: fk()
      .notNull()
      .references(() => trades.id, { onDelete: 'cascade' }),
    yearsExperience: integer(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.tradeId] }), index('user_trades_trade_idx').on(t.tradeId)],
);
