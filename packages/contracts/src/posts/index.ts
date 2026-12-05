import { z } from 'zod';
import { DEFAULT_PAGE_SIZE, type Paginated } from '../common/index.js';
import { provinceCodeSchema, ubigeoSchema } from '../locations/index.js';
import { mediaIdSchema, type MediaResponse } from '../media/index.js';
import { tradeSlugSchema } from '../profiles/index.js';
import type { TradeSlug } from '../trades/index.js';

// Avisos (publicaciones). Dos grandes tipos:
//  - HIRING:    "Se necesita": un cliente, maestro o contratista busca personal o un profesional.
//  - AVAILABLE: "Disponible": un trabajador o profesional ofrece sus servicios.
// El celular nunca viaja con el aviso: se pide con sesión, o los interesados dejan sus datos (CONTACT_MODES).

export const POST_TYPES = {
  HIRING: 'Se necesita',
  AVAILABLE: 'Disponible para trabajar',
} as const;
export type PostType = keyof typeof POST_TYPES;
const POST_TYPE_KEYS = Object.keys(POST_TYPES) as [PostType, ...PostType[]];
export const postTypeSchema = z.enum(POST_TYPE_KEYS, 'Tipo de aviso inválido');

/**
 * ACTIVE: se ve en el listado (mientras no venza). PAUSED: el autor lo ocultó por un tiempo.
 * CLOSED: "cubierto" (ya consiguió personal o trabajo). HIDDEN: dado de baja por moderación.
 */
export const POST_STATUSES = {
  ACTIVE: 'Activo',
  PAUSED: 'Pausado',
  CLOSED: 'Cubierto',
  HIDDEN: 'Dado de baja',
} as const;
export type PostStatus = keyof typeof POST_STATUSES;

/**
 * Modalidad de pago, como se trabaja en obra:
 *  - DAY:        jornal (pago por día). Lo típico de ayudantes, oficiales y fierreros.
 *  - CONTRACT:   por contrato (precio por toda la obra). Lo típico de maestros y contratistas;
 *                el monto es un presupuesto ESTIMADO u opcional ("a cotizar": que lo contacten).
 *  - WEEK/MONTH: sueldo fijo semanal o mensual (operarios, personal estable).
 *  - NEGOTIABLE: a tratar.
 */
export const PAY_PERIODS = {
  DAY: 'Jornal (por día)',
  CONTRACT: 'Por contrato (toda la obra)',
  WEEK: 'Sueldo semanal',
  MONTH: 'Sueldo mensual',
  NEGOTIABLE: 'A tratar',
} as const;
export type PayPeriod = keyof typeof PAY_PERIODS;
const PAY_PERIOD_KEYS = Object.keys(PAY_PERIODS) as [PayPeriod, ...PayPeriod[]];

/** Modalidades donde el monto es obligatorio (en contrato es un estimado opcional). */
export const PAY_AMOUNT_REQUIRED: readonly PayPeriod[] = ['DAY', 'WEEK', 'MONTH'];

/**
 * Modalidad que suele usarse para un oficio (sugerencia al publicar; siempre se puede cambiar).
 * Maestros, especialistas y profesionales: contrato. Ayudantes y cuadrilla: jornal. Operarios: sueldo.
 */
const DAY_TRADES: readonly TradeSlug[] = ['ayudante', 'oficial', 'albanil', 'fierrero', 'encofrador', 'operador-maquinaria'];
export function suggestedPayPeriod(tradeSlug: TradeSlug | undefined): PayPeriod {
  if (!tradeSlug) return 'CONTRACT';
  if (tradeSlug === 'operario') return 'WEEK';
  return DAY_TRADES.includes(tradeSlug) ? 'DAY' : 'CONTRACT';
}

/** Por cuánto tiempo es el trabajo (aproximado). */
export const POST_DURATIONS = {
  DAYS: 'Unos días',
  WEEKS: 'Algunas semanas',
  MONTHS: 'Varios meses',
  PERMANENT: 'Estable / indefinido',
} as const;
export type PostDuration = keyof typeof POST_DURATIONS;
const POST_DURATION_KEYS = Object.keys(POST_DURATIONS) as [PostDuration, ...PostDuration[]];

/**
 * Cómo lo contactan: ven su WhatsApp (con sesión) o los interesados dejan sus datos y él o ella escribe.
 * "Se necesita" siempre va con "Me interesa" (al cliente no lo llenan de mensajes); "Disponible" elige.
 */
export const CONTACT_MODES = {
  WHATSAPP: 'Por WhatsApp',
  INTEREST: 'Que me dejen sus datos',
} as const;
export type ContactMode = keyof typeof CONTACT_MODES;

/** "Se necesita": solo "Me interesa". "Disponible": lo que eligió (WhatsApp por defecto). */
export const contactModeFor = (type: PostType, chosen: ContactMode = 'WHATSAPP'): ContactMode => (type === 'HIRING' ? 'INTEREST' : chosen);

/** Máximo de fotos por aviso (lo que se quiere construir, avance de obra, trabajos anteriores). */
export const MAX_POST_IMAGES = 6;
export const MAX_POST_TRADES = 3;
/** Avisos activos o pausados a la vez por usuario (evita que alguien llene el listado). */
export const MAX_OPEN_POSTS = 10;
/** Días que dura un aviso antes de vencer (se renueva con un toque). */
export const POST_TTL_DAYS = 30;
export const POSTS_PAGE_SIZE = 12;

const soles = (amount: number) => `S/ ${amount.toLocaleString('es-PE', { maximumFractionDigits: 2 })}`;

/** "Jornal: S/ 90 por día", "Contrato: S/ 15,000 aprox.", "Por contrato · a cotizar", "A tratar". */
export function payLabel(post: { payAmount: number | null; payPeriod: PayPeriod }): string {
  const { payAmount: amount, payPeriod } = post;
  switch (payPeriod) {
    case 'CONTRACT':
      return amount == null ? 'Por contrato · a cotizar' : `Contrato: ${soles(amount)} aprox.`;
    case 'DAY':
      return amount == null ? 'Jornal a tratar' : `Jornal: ${soles(amount)} por día`;
    case 'WEEK':
      return amount == null ? 'Sueldo semanal a tratar' : `Sueldo: ${soles(amount)} por semana`;
    case 'MONTH':
      return amount == null ? 'Sueldo mensual a tratar' : `Sueldo: ${soles(amount)} al mes`;
    default:
      return 'A tratar';
  }
}

// ---------- Requests ----------

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .nullable()
    .default(null)
    .transform((v) => v || null);

/** POST /me/posts y PUT /me/posts/:id. */
export const postInputSchema = z
  .object({
    type: postTypeSchema,
    title: z.string().trim().min(5, 'Mínimo 5 letras').max(120, 'Máximo 120 caracteres'),
    description: z.string().trim().min(10, 'Cuenta un poco más (mínimo 10 letras)').max(2000, 'Máximo 2000 caracteres'),
    tradeSlugs: z
      .array(tradeSlugSchema)
      .min(1, 'Elige al menos un oficio')
      .max(MAX_POST_TRADES, `Máximo ${MAX_POST_TRADES} oficios`)
      .refine((list) => new Set(list).size === list.length, 'Hay oficios repetidos'),
    districtUbigeo: ubigeoSchema,
    locationReference: optionalText(200),
    workersNeeded: z.int('Número inválido').min(1, 'Mínimo 1').max(50, 'Máximo 50').nullable().default(null),
    payAmount: z.number('Monto inválido').positive('Monto inválido').max(100_000, 'Monto muy alto').nullable().default(null),
    payPeriod: z.enum(PAY_PERIOD_KEYS, 'Elige cómo se paga'),
    startDate: z.iso.date('Fecha inválida').nullable().default(null),
    duration: z.enum(POST_DURATION_KEYS, 'Duración inválida').nullable().default(null),
    contactMode: z.enum(['WHATSAPP', 'INTEREST'], 'Elige cómo quieres que te contacten').default('WHATSAPP'),
    imageIds: z
      .array(mediaIdSchema)
      .max(MAX_POST_IMAGES, `Máximo ${MAX_POST_IMAGES} fotos`)
      .refine((ids) => new Set(ids).size === ids.length, 'Hay fotos repetidas')
      .default([]),
  })
  .transform((post) => ({
    ...post,
    // "A tratar" no lleva monto (en contrato es opcional: sin monto = "a cotizar");
    // "cuántas personas" solo aplica a "Se necesita".
    payAmount: post.payPeriod === 'NEGOTIABLE' ? null : post.payAmount,
    workersNeeded: post.type === 'HIRING' ? post.workersNeeded : null,
    contactMode: contactModeFor(post.type, post.contactMode),
  }))
  .refine((post) => !PAY_AMOUNT_REQUIRED.includes(post.payPeriod) || post.payAmount !== null, {
    path: ['payAmount'],
    message: 'Escribe el monto o elige “A tratar”',
  });
export type PostInput = z.output<typeof postInputSchema>;

export const postIdSchema = z.coerce.number().int().positive();

/** POST /posts/:id/interest */
export const postInterestSchema = z.object({ message: optionalText(300) });
export type PostInterestInput = z.output<typeof postInterestSchema>;

/** PATCH /me/posts/:id/status: el autor pausa, reactiva o marca como cubierto. */
export const myPostStatusSchema = z.object({ status: z.enum(['ACTIVE', 'PAUSED', 'CLOSED'], 'Estado inválido') });
export type MyPostStatusInput = z.output<typeof myPostStatusSchema>;

/** PATCH /admin/posts/:id/status: moderación (dar de baja o restaurar). */
export const adminPostStatusSchema = z.object({ status: z.enum(['ACTIVE', 'HIDDEN'], 'Estado inválido') });
export type AdminPostStatusInput = z.output<typeof adminPostStatusSchema>;

/** Filtro opcional: un valor inválido se ignora (links viejos o editados a mano no rompen el listado). */
const optionalFilter = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);

/** GET /posts: ?type=&trade=&district=&province=&page= */
export const postListQuerySchema = z.object({
  type: optionalFilter(postTypeSchema),
  trade: optionalFilter(tradeSlugSchema),
  district: optionalFilter(ubigeoSchema),
  province: optionalFilter(provinceCodeSchema),
  page: z.coerce.number().int().min(1).max(500).catch(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).catch(POSTS_PAGE_SIZE).default(POSTS_PAGE_SIZE),
});
export type PostListQuery = z.output<typeof postListQuerySchema>;

/** GET /admin/posts: ?status=&q=&page= */
export const adminPostListQuerySchema = z.object({
  status: optionalFilter(z.enum(Object.keys(POST_STATUSES) as [PostStatus, ...PostStatus[]])),
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .catch(undefined)
    .transform((v) => v || undefined),
  page: z.coerce.number().int().min(1).catch(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).catch(DEFAULT_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});
export type AdminPostListQuery = z.output<typeof adminPostListQuerySchema>;

// ---------- Responses ----------

export type PostAuthor = {
  id: number;
  firstName: string;
  lastName: string;
  avatar: MediaResponse | null;
  headline: string | null;
};

/** Tarjeta del listado. */
export type PostSummary = {
  id: number;
  type: PostType;
  title: string;
  trades: { slug: TradeSlug; name: string }[];
  districtName: string;
  provinceName: string;
  workersNeeded: number | null;
  payAmount: number | null;
  payPeriod: PayPeriod;
  startDate: string | null;
  duration: PostDuration | null;
  cover: MediaResponse | null;
  imagesCount: number;
  author: PostAuthor;
  createdAt: string;
};

/** Detalle del aviso (también lo que ve el autor en "Mis avisos" y lo que edita). */
export type PostResponse = PostSummary & {
  description: string;
  districtUbigeo: string;
  locationReference: string | null;
  images: MediaResponse[];
  contactMode: ContactMode;
  /** Activo y vigente: recibe contactos. */
  canContact: boolean;
  /** Quien mira ya marcó "Me interesa". */
  myInterest: boolean;
  /** Solo para su autor. */
  stats: PostOwnerStats | null;
  status: PostStatus;
  expiresAt: string;
  /** Activo pero pasó su fecha: no se ve en el listado hasta renovarlo. */
  isExpired: boolean;
  updatedAt: string;
};

export type PostOwnerStats = {
  /** Personas que pidieron su WhatsApp desde este aviso. */
  contacts: number;
  interests: number;
  newInterests: number;
};

/** Interesado en un aviso (solo lo ve su autor). */
export type PostInterestRow = {
  user: PostAuthor;
  /** E.164: aceptó compartirlo al marcar "Me interesa". */
  phone: string;
  message: string | null;
  isNew: boolean;
  /** El autor ya le escribió (con el botón de WhatsApp de la lista). */
  contacted: boolean;
  createdAt: string;
};

export type PostListResponse = Paginated<PostSummary>;

/** Fila de moderación. */
export type AdminPostRow = PostSummary & { status: PostStatus; isExpired: boolean; authorPhone: string };
export type AdminPostListResponse = Paginated<AdminPostRow>;
