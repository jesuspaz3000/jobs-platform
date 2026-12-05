import { index, pgTable, unique, varchar } from 'drizzle-orm/pg-core';
import { fk, id, tsz } from '../../shared/database/columns.js';
import { users } from '../identity/identity.schema.js';
import { posts } from '../posts/posts.schema.js';

// ------------------------------------------------------------
// Quién pidió el WhatsApp de quién (desde un aviso o desde su perfil: post_id NULL).
// Sirve para el límite diario por cuenta y para contar cuántas personas contactaron por un aviso.
// ------------------------------------------------------------

export const contactReveals = pgTable(
  'contact_reveals',
  {
    id: id(),
    viewerId: fk()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    targetUserId: fk()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    postId: fk().references(() => posts.id, { onDelete: 'cascade' }),
    createdAt: tsz().notNull().defaultNow(),
    /** Última vez que lo pidió (el límite mira las últimas 24 horas). */
    lastAt: tsz().notNull().defaultNow(),
  },
  (t) => [
    unique('contact_reveals_once').on(t.viewerId, t.targetUserId, t.postId).nullsNotDistinct(),
    index('contact_reveals_viewer_idx').on(t.viewerId, t.lastAt),
    index('contact_reveals_post_idx').on(t.postId),
  ],
);

// ------------------------------------------------------------
// "Me interesa": el trabajador acepta compartir su celular con quien publicó el aviso.
// Retirarlo no borra la fila: volver a marcarlo no reinicia el límite ni repite el correo.
// ------------------------------------------------------------

export const postInterests = pgTable(
  'post_interests',
  {
    id: id(),
    postId: fk()
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    userId: fk()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    message: varchar({ length: 300 }),
    createdAt: tsz().notNull().defaultNow(),
    /** Cuándo lo vio el autor. */
    seenAt: tsz(),
    /** El autor le escribió desde la lista: no recibe el "ya se cubrió". */
    contactedAt: tsz(),
    withdrawnAt: tsz(),
  },
  (t) => [unique('post_interests_once').on(t.postId, t.userId), index('post_interests_user_idx').on(t.userId, t.createdAt)],
);
