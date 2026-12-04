import { z } from 'zod';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, type Paginated } from '../common/index.js';

// Oficios / especialidades de construcción. La tabla `trades` de la BD se siembra con esta lista
// (migración 0001_seed_trades.sql): si se agrega uno aquí, agregarlo también en una migración.

export const TRADE_GROUPS = {
  OBRA: 'Mano de obra',
  ESPECIALIDAD: 'Especialidades',
  PROFESIONAL: 'Profesionales',
} as const;
export type TradeGroup = keyof typeof TRADE_GROUPS;

export const TRADES = [
  { slug: 'maestro-de-obra', name: 'Maestro de obra', group: 'OBRA' },
  { slug: 'operario', name: 'Operario', group: 'OBRA' },
  { slug: 'oficial', name: 'Oficial', group: 'OBRA' },
  { slug: 'ayudante', name: 'Ayudante / Peón', group: 'OBRA' },
  { slug: 'albanil', name: 'Albañil', group: 'OBRA' },
  { slug: 'fierrero', name: 'Fierrero', group: 'ESPECIALIDAD' },
  { slug: 'encofrador', name: 'Encofrador / Carpintero de obra', group: 'ESPECIALIDAD' },
  { slug: 'electricista', name: 'Electricista', group: 'ESPECIALIDAD' },
  { slug: 'gasfitero', name: 'Gasfitero', group: 'ESPECIALIDAD' },
  { slug: 'soldador', name: 'Soldador / Estructuras metálicas', group: 'ESPECIALIDAD' },
  { slug: 'pintor', name: 'Pintor', group: 'ESPECIALIDAD' },
  { slug: 'enchapador', name: 'Enchapador (mayólica, porcelanato)', group: 'ESPECIALIDAD' },
  { slug: 'drywall', name: 'Drywall y cielo raso', group: 'ESPECIALIDAD' },
  { slug: 'carpintero', name: 'Carpintero (madera, melamina)', group: 'ESPECIALIDAD' },
  { slug: 'vidriero', name: 'Vidriero / Aluminio', group: 'ESPECIALIDAD' },
  { slug: 'operador-maquinaria', name: 'Operador de maquinaria', group: 'ESPECIALIDAD' },
  { slug: 'ingeniero-civil', name: 'Ingeniero civil', group: 'PROFESIONAL' },
  { slug: 'arquitecto', name: 'Arquitecto', group: 'PROFESIONAL' },
  { slug: 'topografo', name: 'Topógrafo', group: 'PROFESIONAL' },
  { slug: 'contratista', name: 'Contratista', group: 'PROFESIONAL' },
] as const satisfies readonly { slug: string; name: string; group: TradeGroup }[];

export type TradeSlug = (typeof TRADES)[number]['slug'];

// ---------- Oferta y demanda (panel) ----------

/** Días que mira la columna de contactos. */
export const TRADE_STATS_DAYS = 30;

/** GET /admin/trades: una fila por oficio. */
export type AdminTradeStatsRow = {
  slug: TradeSlug;
  name: string;
  group: TradeGroup;
  /** Avisos "Se necesita" vigentes que piden este oficio. */
  openPosts: number;
  /** Personas que piden esos avisos (sin número, cuenta 1). */
  peopleNeeded: number;
  /** Personas que salen en /workers con este oficio. */
  available: number;
  /** Personas con este oficio en su perfil (disponibles o no). */
  profiles: number;
  /** WhatsApp pedidos y "Me interesa" en avisos de este oficio (últimos TRADE_STATS_DAYS días). */
  contacts: number;
};

/**
 * SHORTAGE: piden más personas de las que hay disponibles (a quién salir a buscar).
 * NO_DEMAND: hay disponibles y nadie los pide. BALANCED: hay de los dos. EMPTY: sin actividad.
 */
export const TRADE_BALANCES = {
  SHORTAGE: 'Faltan trabajadores',
  NO_DEMAND: 'Sin pedidos',
  BALANCED: 'Cubierto',
  EMPTY: 'Sin actividad',
} as const;
export type TradeBalance = keyof typeof TRADE_BALANCES;

export function tradeBalance(row: Pick<AdminTradeStatsRow, 'peopleNeeded' | 'available'>): TradeBalance {
  if (row.peopleNeeded > row.available) return 'SHORTAGE';
  if (row.available > 0 && row.peopleNeeded === 0) return 'NO_DEMAND';
  return row.available > 0 ? 'BALANCED' : 'EMPTY';
}

/** Personas que faltan (negativo: sobran). */
export const tradeGap = (row: Pick<AdminTradeStatsRow, 'peopleNeeded' | 'available'>) => row.peopleNeeded - row.available;

/** Orden de la tabla (siempre de mayor a menor, salvo el nombre). */
export const TRADE_STATS_SORTS = {
  gap: 'Donde más falta',
  peopleNeeded: 'Más pedidos',
  available: 'Más disponibles',
  contacts: 'Más contactos',
  name: 'Nombre',
} as const;
export type TradeStatsSort = keyof typeof TRADE_STATS_SORTS;

const keysOf = <T extends Record<string, string>>(record: T) => Object.keys(record) as [keyof T & string, ...(keyof T & string)[]];

/** GET /admin/trades: ?q=&group=&balance=&sort=&page=&pageSize= (un valor inválido se ignora). */
export const adminTradeStatsQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(60)
    .optional()
    .catch(undefined)
    .transform((v) => v || undefined),
  group: z.enum(keysOf(TRADE_GROUPS)).optional().catch(undefined),
  balance: z.enum(keysOf(TRADE_BALANCES)).optional().catch(undefined),
  sort: z.enum(keysOf(TRADE_STATS_SORTS)).catch('gap').default('gap'),
  page: z.coerce.number().int().min(1).catch(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).catch(DEFAULT_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});
export type AdminTradeStatsQuery = z.output<typeof adminTradeStatsQuerySchema>;

export type AdminTradeStatsResponse = Paginated<AdminTradeStatsRow> & {
  /** Oficios donde faltan trabajadores (de todos, sin filtros), el que más falta primero. */
  shortage: { slug: TradeSlug; name: string; gap: number }[];
};

// ---------- Responses ----------

export type TradeResponse = {
  id: number;
  slug: string;
  name: string;
  group: TradeGroup;
};
