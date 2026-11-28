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

// ---------- Responses ----------

export type TradeResponse = {
  id: number;
  slug: string;
  name: string;
  group: TradeGroup;
};
