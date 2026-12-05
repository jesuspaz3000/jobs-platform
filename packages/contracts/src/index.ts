// Punto de entrada de @jobs/contracts: esquemas Zod, constantes y tipos compartidos API <-> Web.
import { z } from 'zod';

// Mensajes de validación por defecto en español (API y frontend comparten esta configuración).
z.config(z.locales.es());

export * from './admin/index.js';
export * from './common/index.js';
export * from './locations/index.js';
export * from './media/index.js';
export * from './notifications/index.js';
export * from './posts/index.js';
export * from './profiles/index.js';
export * from './trades/index.js';
export * from './users/index.js';
export * from './workers/index.js';
