import type { PostStatus, PostType } from '../posts/index.js';
import type { TradeSlug } from '../trades/index.js';
import type { UserRole, UserStatus } from '../users/index.js';

// Inicio del panel (/admin): un vistazo a la plataforma y lo último que pasó.

/** Cuántos avisos y usuarios recientes se muestran. */
export const OVERVIEW_RECENT = 5;
/** Días que cuentan como "esta semana" para las cuentas nuevas. */
export const OVERVIEW_NEW_DAYS = 7;

export type AdminOverview = {
  users: {
    total: number;
    /** Creadas en los últimos OVERVIEW_NEW_DAYS días. */
    newThisWeek: number;
    /** Registro asistido que todavía no ingresa (perfil oculto). */
    pendingFirstLogin: number;
    suspended: number;
  };
  posts: {
    /** "Se necesita" vigentes y cuántas personas piden en total. */
    hiring: number;
    peopleNeeded: number;
    /** "Disponible" vigentes. */
    available: number;
    /** Dados de baja por moderación. */
    hidden: number;
  };
  /** Personas en el directorio /workers (la misma regla del listado). */
  workersAvailable: number;
  /** WhatsApp pedidos y "Me interesa" en los últimos TRADE_STATS_DAYS días. */
  contacts: number;
  /** Los oficios donde más faltan trabajadores. */
  shortage: { slug: TradeSlug; name: string; gap: number }[];
  recentPosts: {
    id: number;
    title: string;
    type: PostType;
    status: PostStatus;
    authorName: string;
    districtName: string;
    createdAt: string;
  }[];
  recentUsers: {
    id: number;
    firstName: string;
    lastName: string;
    role: UserRole;
    status: UserStatus;
    createdAt: string;
    lastLoginAt: string | null;
  }[];
};
