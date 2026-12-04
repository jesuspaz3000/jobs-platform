import { type AnyPgColumn, boolean, index, integer, pgTable, text, uuid, varchar } from 'drizzle-orm/pg-core';
import { fk, id, timestamps, tsz } from '../../shared/database/columns.js';
import { districts } from '../locations/locations.schema.js';
import { media } from '../media/media.schema.js';

// ------------------------------------------------------------
// Usuarios: cualquier persona (cliente, maestro, operario, ayudante, ingeniero...).
// No hay "tipos de cuenta": cada usuario puede publicar que necesita personal
// o que está disponible. Su perfil indica sus oficios (user_trades).
// ------------------------------------------------------------

export const users = pgTable('users', {
  id: id(),
  /** Opcional: muchos maestros no usan correo. Normalizado a minúsculas. Único si existe. */
  email: varchar({ length: 255 }).unique(),
  passwordHash: varchar({ length: 255 }).notNull(), // argon2id
  firstName: varchar({ length: 100 }).notNull(),
  lastName: varchar({ length: 100 }).notNull(),
  /**
   * Celular peruano en E.164 (+519XXXXXXXX). Obligatorio y único: es el identificador principal
   * para ingresar y el contacto por WhatsApp.
   */
  phone: varchar({ length: 20 }).notNull().unique(),
  /** Mostrar el botón de WhatsApp en sus avisos y perfil. */
  showWhatsapp: boolean().notNull().default(true),
  /** Distrito donde vive / trabaja (ubigeo INEI). */
  districtUbigeo: varchar({ length: 6 }).references(() => districts.code),
  // ----- Perfil de trabajo ("CV sin papeles") -----
  /** Frase corta que lo presenta: "Maestro de obra con 15 años en casas de material noble". */
  headline: varchar({ length: 120 }),
  bio: text(),
  /** Foto de perfil. Referencia diferida (función): media también apunta a users. */
  avatarMediaId: fk().references((): AnyPgColumn => media.id, { onDelete: 'set null' }),
  /** Tareas que sabe hacer ("Tarrajeo", "Vaciado de techos"). */
  skills: text().array().notNull().default([]),
  /** Busca trabajo ahora. */
  isAvailable: boolean().notNull().default(true),
  hasOwnTools: boolean().notNull().default(false),
  role: varchar({ length: 20 }).notNull().default('USER'), // USER | MODERATOR | ADMIN
  status: varchar({ length: 20 }).notNull().default('ACTIVE'), // ACTIVE | SUSPENDED
  emailVerifiedAt: tsz(),
  failedLoginAttempts: integer().notNull().default(0),
  lockedUntil: tsz(),
  lastLoginAt: tsz(),
  ...timestamps,
});

// ------------------------------------------------------------
// Sesiones: token opaco en cookie httpOnly; en la BD solo el SHA-256.
// ------------------------------------------------------------

export const userSessions = pgTable(
  'user_sessions',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: fk()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: varchar({ length: 64 }).notNull().unique(),
    ipAddress: varchar({ length: 45 }),
    userAgent: varchar({ length: 500 }),
    createdAt: tsz().notNull().defaultNow(),
    lastSeenAt: tsz().notNull().defaultNow(),
    expiresAt: tsz().notNull(),
    revokedAt: tsz(),
  },
  (t) => [index('user_sessions_user_idx').on(t.userId), index('user_sessions_expires_idx').on(t.expiresAt)],
);

// ------------------------------------------------------------
// Enlaces para cambiar la contraseña: se envían por correo; en la BD solo el SHA-256.
// ------------------------------------------------------------

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: fk()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: varchar({ length: 64 }).notNull().unique(),
    createdAt: tsz().notNull().defaultNow(),
    expiresAt: tsz().notNull(),
    /** Usado o anulado (cambió la contraseña o el correo). */
    usedAt: tsz(),
  },
  (t) => [index('password_reset_tokens_user_idx').on(t.userId, t.createdAt)],
);
