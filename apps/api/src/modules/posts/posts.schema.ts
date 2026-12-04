import { date, index, integer, numeric, pgTable, primaryKey, text, varchar } from 'drizzle-orm/pg-core';
import { fk, id, timestamps, tsz } from '../../shared/database/columns.js';
import { districts } from '../locations/locations.schema.js';
import { users } from '../identity/identity.schema.js';
import { media } from '../media/media.schema.js';
import { trades } from '../trades/trades.schema.js';

// ------------------------------------------------------------
// Avisos.
//  HIRING    -> "Se necesita": cliente / maestro / contratista busca personal o profesional.
//  AVAILABLE -> "Disponible": trabajador o profesional ofrece sus servicios.
// ------------------------------------------------------------

export const posts = pgTable(
  'posts',
  {
    id: id(),
    authorId: fk()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: varchar({ length: 20 }).notNull(), // HIRING | AVAILABLE
    title: varchar({ length: 120 }).notNull(),
    description: text().notNull(),
    /** Distrito de la obra / donde ofrece trabajo (ubigeo INEI). */
    districtUbigeo: varchar({ length: 6 })
      .notNull()
      .references(() => districts.code),
    /** Referencia libre (sector, calle, "cerca al mercado"). Nunca la dirección exacta obligatoria. */
    locationReference: varchar({ length: 200 }),
    /** HIRING: cuántas personas se necesitan. */
    workersNeeded: integer(),
    /** Monto en soles (PEN). NULL = a tratar. */
    payAmount: numeric({ precision: 10, scale: 2 }),
    payPeriod: varchar({ length: 20 }).notNull().default('NEGOTIABLE'), // DAY (jornal) | CONTRACT | WEEK | MONTH | NEGOTIABLE
    startDate: date({ mode: 'string' }),
    /** Por cuánto tiempo es el trabajo: DAYS | WEEKS | MONTHS | PERMANENT (aproximado). */
    duration: varchar({ length: 20 }),
    /** WHATSAPP: quien inicia sesión ve el número. INTEREST: no se muestra, los interesados dejan sus datos. */
    contactMode: varchar({ length: 20 }).notNull().default('WHATSAPP'),
    /** Reservado: otro WhatsApp para este aviso. Hoy se usa siempre el celular de la cuenta. */
    contactPhone: varchar({ length: 20 }),
    status: varchar({ length: 20 }).notNull().default('ACTIVE'), // ACTIVE | PAUSED | CLOSED | HIDDEN
    viewsCount: integer().notNull().default(0),
    /** Vence automáticamente para que el listado no se llene de avisos viejos. */
    expiresAt: tsz(),
    ...timestamps,
  },
  (t) => [
    index('posts_listing_idx').on(t.status, t.type, t.createdAt),
    index('posts_district_idx').on(t.districtUbigeo, t.status),
    index('posts_author_idx').on(t.authorId),
  ],
);

/** Oficios que pide (HIRING) u ofrece (AVAILABLE) un aviso. */
export const postTrades = pgTable(
  'post_trades',
  {
    postId: fk()
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    tradeId: fk()
      .notNull()
      .references(() => trades.id, { onDelete: 'restrict' }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.tradeId] }), index('post_trades_trade_idx').on(t.tradeId)],
);

/** Fotos del aviso (lo que se quiere construir, el avance de obra o trabajos anteriores). */
export const postImages = pgTable(
  'post_images',
  {
    postId: fk()
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    mediaId: fk()
      .notNull()
      .references(() => media.id, { onDelete: 'cascade' }),
    position: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.postId, t.mediaId] }), index('post_images_media_idx').on(t.mediaId)],
);
