// Avisos (publicaciones). Dos grandes tipos:
//  - HIRING:    "Se necesita": un cliente, maestro o contratista busca personal o un profesional.
//  - AVAILABLE: "Disponible": un trabajador o profesional ofrece sus servicios.

export const POST_TYPES = {
  HIRING: 'Se necesita',
  AVAILABLE: 'Disponible para trabajar',
} as const;
export type PostType = keyof typeof POST_TYPES;

export const POST_STATUSES = {
  ACTIVE: 'Activo',
  CLOSED: 'Cerrado',
  HIDDEN: 'Oculto por moderación',
} as const;
export type PostStatus = keyof typeof POST_STATUSES;

/** Cómo se paga el trabajo (o cómo cobra el trabajador). */
export const PAY_PERIODS = {
  DAY: 'Por día',
  WEEK: 'Por semana',
  JOB: 'Por obra / a destajo',
  NEGOTIABLE: 'A tratar',
} as const;
export type PayPeriod = keyof typeof PAY_PERIODS;

/** Máximo de fotos por aviso (lo que se quiere construir, avance de obra, trabajos anteriores). */
export const MAX_POST_IMAGES = 6;
