import { z } from 'zod';
import { ubigeoSchema } from '../locations/index.js';
import { mediaIdSchema, type MediaResponse } from '../media/index.js';
import type { PayPeriod } from '../posts/index.js';
import { TRADES, type TradeSlug } from '../trades/index.js';
import { personNameSchema } from '../users/index.js';

// Perfil de trabajo: el "CV sin papeles". Pensado para maestros que trabajaron siempre de manera
// informal: en vez de redactar un CV, eligen sus oficios, marcan lo que saben hacer y suben fotos
// de obras que hicieron ("Mis trabajos").

export const MAX_PROFILE_TRADES = 5;
export const MAX_SKILLS = 20;
export const MAX_PORTFOLIO_ITEMS = 12;
export const MAX_PORTFOLIO_IMAGES = 6;

/** Opciones de experiencia (el valor es el mínimo de años del rango). */
export const EXPERIENCE_OPTIONS = [
  { value: 0, label: 'Menos de 1 año' },
  { value: 1, label: '1 a 2 años' },
  { value: 3, label: '3 a 5 años' },
  { value: 6, label: '6 a 10 años' },
  { value: 11, label: '11 a 20 años' },
  { value: 21, label: 'Más de 20 años' },
] as const;

/** Texto corto para la experiencia ("6 a 10 años"). */
export function experienceLabel(years: number | null | undefined): string | null {
  if (years == null) return null;
  const option = [...EXPERIENCE_OPTIONS].reverse().find((o) => years >= o.value);
  return option?.label ?? null;
}

/**
 * Tareas sugeridas por oficio: el maestro las marca con un toque en vez de escribirlas.
 * También puede agregar las suyas.
 */
export const SKILL_SUGGESTIONS: Record<TradeSlug, readonly string[]> = {
  'maestro-de-obra': ['Lectura de planos', 'Dirección de cuadrillas', 'Metrados', 'Casas de material noble', 'Ampliaciones', 'Vaciado de techos'],
  operario: ['Asentado de ladrillo', 'Tarrajeo', 'Vaciado de concreto', 'Encofrado', 'Contrapiso', 'Columnas y vigas'],
  oficial: ['Asentado de ladrillo', 'Tarrajeo', 'Mezcla de concreto', 'Armado de andamios', 'Habilitado de fierro'],
  ayudante: ['Mezcla de concreto', 'Acarreo de materiales', 'Excavación', 'Limpieza de obra', 'Apoyo en vaciados'],
  albanil: ['Asentado de ladrillo', 'Tarrajeo', 'Contrapiso', 'Cercos y muros', 'Falso piso', 'Derrames y bruñas'],
  fierrero: ['Habilitado de fierro', 'Armado de columnas', 'Armado de zapatas', 'Armado de losas', 'Lectura de planos de estructuras'],
  encofrador: ['Encofrado de columnas', 'Encofrado de vigas', 'Encofrado de losas', 'Escaleras', 'Desencofrado'],
  electricista: ['Instalaciones domiciliarias', 'Tableros eléctricos', 'Pozo a tierra', 'Luminarias', 'Cableado y entubado', 'Reparaciones'],
  gasfitero: ['Instalaciones de agua', 'Desagüe', 'Sanitarios', 'Termas', 'Tanques y cisternas', 'Detección de fugas'],
  soldador: ['Soldadura eléctrica', 'Techos metálicos', 'Puertas y rejas', 'Estructuras metálicas', 'Escaleras metálicas'],
  pintor: ['Pintura de interiores', 'Pintura de fachadas', 'Empastado', 'Pintura de rejas', 'Impermeabilización'],
  enchapador: ['Mayólica', 'Porcelanato', 'Cerámico de pisos', 'Baños y cocinas', 'Contrazócalos'],
  drywall: ['Tabiques de drywall', 'Cielo raso', 'Baldosas acústicas', 'Muebles de drywall', 'Empaste y acabado'],
  carpintero: ['Puertas', 'Ventanas de madera', 'Muebles de melamina', 'Closets', 'Cocinas empotradas', 'Pisos de madera'],
  vidriero: ['Ventanas de aluminio', 'Mamparas', 'Espejos', 'Puertas de vidrio templado', 'Cambio de vidrios'],
  'operador-maquinaria': ['Retroexcavadora', 'Cargador frontal', 'Excavadora', 'Volquete', 'Rodillo compactador', 'Mezcladora'],
  'ingeniero-civil': ['Residencia de obra', 'Supervisión', 'Expedientes técnicos', 'Diseño estructural', 'Licencias de construcción', 'Valorizaciones'],
  arquitecto: ['Diseño de viviendas', 'Planos para licencia', 'Remodelaciones', 'Diseño de interiores', 'Modelado 3D'],
  topografo: ['Levantamiento topográfico', 'Replanteo de obra', 'Nivelación', 'Linderos', 'Estación total y GPS'],
  contratista: ['Obras llave en mano', 'Casas de material noble', 'Remodelaciones', 'Personal propio', 'Presupuestos'],
};

/** Sugerencias para los oficios elegidos, sin repetir. */
export function suggestedSkills(tradeSlugs: readonly string[]): string[] {
  const all = tradeSlugs.flatMap((slug) => SKILL_SUGGESTIONS[slug as TradeSlug] ?? []);
  return [...new Set(all)];
}

/** Tareas que corresponden a estos oficios: quita las sugeridas solo para otros (las propias se quedan). */
export function relevantSkills(skills: readonly string[], tradeSlugs: readonly string[]): string[] {
  const fits = new Set(suggestedSkills(tradeSlugs));
  const known = new Set(Object.values(SKILL_SUGGESTIONS).flat());
  return skills.filter((s) => fits.has(s) || !known.has(s));
}

// ---------- Campos ----------

const TRADE_SLUGS = TRADES.map((t) => t.slug) as [TradeSlug, ...TradeSlug[]];
export const tradeSlugSchema = z.enum(TRADE_SLUGS, 'Oficio inválido');

/** Texto opcional: vacío se guarda como null. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .nullable()
    .transform((v) => v || null);

const skillSchema = z.string().trim().min(2, 'Mínimo 2 letras').max(40, 'Máximo 40 caracteres');

// ---------- Requests ----------

/** PATCH /me/profile: solo se envían los campos que cambian. */
export const updateProfileSchema = z
  .object({
    firstName: personNameSchema,
    lastName: personNameSchema,
    /** Frase corta: "Maestro de obra con 15 años en casas de material noble". */
    headline: optionalText(120),
    bio: optionalText(1000),
    districtUbigeo: ubigeoSchema.nullable(),
    /** Busca trabajo ahora. */
    isAvailable: z.boolean(),
    /** Tiene herramientas propias. */
    hasOwnTools: z.boolean(),
    showWhatsapp: z.boolean(),
    skills: z
      .array(skillSchema)
      .max(MAX_SKILLS, `Máximo ${MAX_SKILLS} tareas`)
      // Sin repetidos (sin distinguir mayúsculas).
      .transform((list) => list.filter((s, i) => list.findIndex((o) => o.toLowerCase() === s.toLowerCase()) === i)),
    avatarId: mediaIdSchema.nullable(),
  })
  .partial();
export type UpdateProfileInput = z.output<typeof updateProfileSchema>;

/** PUT /me/profile/trades: reemplaza los oficios del perfil. */
export const setProfileTradesSchema = z.object({
  trades: z
    .array(z.object({ slug: tradeSlugSchema, yearsExperience: z.int().min(0).max(60).nullable() }))
    .max(MAX_PROFILE_TRADES, `Máximo ${MAX_PROFILE_TRADES} oficios`)
    .refine((list) => new Set(list.map((t) => t.slug)).size === list.length, 'Hay oficios repetidos'),
});
export type SetProfileTradesInput = z.output<typeof setProfileTradesSchema>;

/** POST /me/portfolio y PUT /me/portfolio/:id: un trabajo hecho, con sus fotos. */
export const portfolioItemSchema = z.object({
  title: z.string().trim().min(3, 'Mínimo 3 letras').max(120, 'Máximo 120 caracteres'),
  description: optionalText(1000).default(null),
  tradeSlug: tradeSlugSchema.nullable().default(null),
  districtUbigeo: ubigeoSchema.nullable().default(null),
  year: z.int().min(1970, 'Año inválido').max(2100, 'Año inválido').nullable().default(null),
  imageIds: z
    .array(mediaIdSchema)
    .min(1, 'Sube al menos una foto del trabajo')
    .max(MAX_PORTFOLIO_IMAGES, `Máximo ${MAX_PORTFOLIO_IMAGES} fotos`)
    .refine((ids) => new Set(ids).size === ids.length, 'Hay fotos repetidas'),
});
export type PortfolioItemInput = z.output<typeof portfolioItemSchema>;

export const portfolioItemIdSchema = z.coerce.number().int().positive();

// ---------- Responses ----------

export type ProfileTrade = { slug: TradeSlug; name: string; yearsExperience: number | null };

export type PortfolioItemResponse = {
  id: number;
  title: string;
  description: string | null;
  tradeSlug: TradeSlug | null;
  districtUbigeo: string | null;
  districtName: string | null;
  year: number | null;
  images: MediaResponse[];
};

export type MyProfileResponse = {
  /** Id del usuario: su perfil público está en /profile/{id}. */
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  avatar: MediaResponse | null;
  headline: string | null;
  bio: string | null;
  districtUbigeo: string | null;
  districtName: string | null;
  isAvailable: boolean;
  hasOwnTools: boolean;
  showWhatsapp: boolean;
  skills: string[];
  trades: ProfileTrade[];
  portfolio: PortfolioItemResponse[];
};

/** GET /profiles/:id: perfil público (lo que ve un cliente). Sin correo ni datos de la cuenta. */
export type PublicProfileResponse = {
  id: number;
  firstName: string;
  lastName: string;
  avatar: MediaResponse | null;
  headline: string | null;
  bio: string | null;
  districtName: string | null;
  provinceName: string | null;
  isAvailable: boolean;
  hasOwnTools: boolean;
  /** Eligió mostrar su WhatsApp: se pide con POST /profiles/:id/contact (con sesión). */
  hasWhatsapp: boolean;
  skills: string[];
  trades: ProfileTrade[];
  portfolio: PortfolioItemResponse[];
  /** Su aviso "Disponible" vigente más reciente. */
  ad: { id: number; title: string; payAmount: number | null; payPeriod: PayPeriod } | null;
  /** ISO: "En ChambaPro desde ...". */
  memberSince: string;
};

export const profileIdSchema = z.coerce.number().int().positive();

// ---------- Avance del perfil ----------

export const PROFILE_STEPS = {
  trades: 'Tus oficios',
  skills: 'Lo que sabes hacer',
  photo: 'Tu foto',
  district: 'Dónde trabajas',
  portfolio: 'Fotos de tus trabajos',
} as const;
export type ProfileStepKey = keyof typeof PROFILE_STEPS;

/** Cuánto le falta al perfil (lo usan la web y, más adelante, el listado de trabajadores). */
export function profileCompletion(
  p: Pick<MyProfileResponse, 'trades' | 'skills' | 'avatar' | 'districtUbigeo' | 'portfolio'>,
): { percent: number; steps: { key: ProfileStepKey; label: string; done: boolean }[] } {
  const done: Record<ProfileStepKey, boolean> = {
    trades: p.trades.length > 0,
    skills: p.skills.length >= 3,
    photo: p.avatar !== null,
    district: p.districtUbigeo !== null,
    portfolio: p.portfolio.length > 0,
  };
  const steps = (Object.keys(PROFILE_STEPS) as ProfileStepKey[]).map((key) => ({
    key,
    label: PROFILE_STEPS[key],
    done: done[key],
  }));
  const percent = Math.round((steps.filter((s) => s.done).length / steps.length) * 100);
  return { percent, steps };
}
