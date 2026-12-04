import { z } from 'zod';
import { type Paginated } from '../common/index.js';
import { provinceCodeSchema, ubigeoSchema } from '../locations/index.js';
import type { MediaResponse } from '../media/index.js';
import type { PayPeriod } from '../posts/index.js';
import { EXPERIENCE_OPTIONS, type ProfileTrade, tradeSlugSchema } from '../profiles/index.js';
import { TRADE_GROUPS, type TradeGroup } from '../trades/index.js';

// Directorio de trabajadores: personas (no avisos), una tarjeta por cada una. Quien tiene un aviso "Disponible"
// vigente se muestra y se filtra por lo que ofrece ahí; quien no, y busca trabajo, por su perfil.

export const WORKERS_PAGE_SIZE = 12;
export const WORKER_CARD_IMAGES = 3;
export const WORKER_CARD_SKILLS = 4;

export const WORKER_SORTS = {
  complete: 'Perfil más completo',
  experience: 'Más experiencia',
  recent: 'Más recientes',
} as const;
export type WorkerSort = keyof typeof WORKER_SORTS;

/** "Desde N años" para el filtro (los mismos cortes del perfil, sin "menos de 1 año"). */
export const MIN_YEARS_OPTIONS = EXPERIENCE_OPTIONS.map((o) => o.value).filter((v) => v > 0);

/** Valor inválido = sin filtro (links viejos o editados a mano no rompen el listado). */
const optionalFilter = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);
/** "?tools=1" */
const flag = z
  .literal('1')
  .transform(() => true)
  .optional()
  .catch(undefined);

/** GET /workers */
export const workerListQuerySchema = z.object({
  q: optionalFilter(z.string().trim().max(60)).transform((v) => v || undefined),
  group: optionalFilter(z.enum(Object.keys(TRADE_GROUPS) as [TradeGroup, ...TradeGroup[]])),
  trade: optionalFilter(tradeSlugSchema),
  district: optionalFilter(ubigeoSchema),
  province: optionalFilter(provinceCodeSchema),
  /** Años mínimos (en el oficio o grupo elegido, si hay). */
  years: optionalFilter(z.coerce.number().int().min(1).max(60)),
  /** Herramientas propias. */
  tools: flag,
  /** Con fotos de sus trabajos. */
  photos: flag,
  /** Con aviso "Disponible" vigente (dice cuánto cobra). */
  ad: flag,
  sort: z.enum(Object.keys(WORKER_SORTS) as [WorkerSort, ...WorkerSort[]]).catch('complete').default('complete'),
  page: z.coerce.number().int().min(1).max(500).catch(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).catch(WORKERS_PAGE_SIZE).default(WORKERS_PAGE_SIZE),
});
export type WorkerListQuery = z.output<typeof workerListQuerySchema>;

/** Aviso "Disponible" vigente más reciente de la persona. */
export type WorkerAd = {
  id: number;
  title: string;
  payAmount: number | null;
  payPeriod: PayPeriod;
};

export type WorkerSummary = {
  id: number;
  firstName: string;
  lastName: string;
  avatar: MediaResponse | null;
  /** Título de su aviso o, sin aviso, su frase de presentación. */
  headline: string | null;
  districtName: string | null;
  provinceName: string | null;
  hasOwnTools: boolean;
  /** Lo que ofrece: los oficios de su aviso o, sin aviso, los de su perfil. */
  trades: ProfileTrade[];
  skills: string[];
  skillsCount: number;
  /** Fotos de su aviso o, si no tiene, de sus trabajos. */
  images: MediaResponse[];
  worksCount: number;
  ad: WorkerAd | null;
};

export type WorkerListResponse = Paginated<WorkerSummary>;
