import { index, integer, pgTable, unique, uuid, varchar } from 'drizzle-orm/pg-core';
import { fk, id, tsz } from '../../shared/database/columns.js';
import { users } from '../identity/identity.schema.js';

// ------------------------------------------------------------
// Imágenes subidas por los usuarios (foto de perfil, fotos de sus trabajos y de sus avisos).
// El archivo vive en el almacenamiento (MediaStorage); aquí, sus datos y de quién es.
// En las URLs viaja `publicId` (UUID), no el id correlativo: no se pueden recorrer.
// ------------------------------------------------------------

export const media = pgTable(
  'media',
  {
    id: id(),
    publicId: uuid().notNull().unique().defaultRandom(),
    ownerId: fk()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Ruta relativa en el almacenamiento (la genera el servidor). */
    storageKey: varchar({ length: 500 }).notNull(),
    mimeType: varchar({ length: 50 }).notNull(),
    sizeBytes: integer().notNull(),
    width: integer(),
    height: integer(),
    /** SHA-256 del archivo: si el usuario sube la misma foto otra vez, se reutiliza. */
    checksumSha256: varchar({ length: 64 }).notNull(),
    createdAt: tsz().notNull().defaultNow(),
  },
  (t) => [index('media_owner_idx').on(t.ownerId), unique('media_owner_checksum_unique').on(t.ownerId, t.checksumSha256)],
);
