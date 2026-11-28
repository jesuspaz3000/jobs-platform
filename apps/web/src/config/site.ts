import { LAUNCH_REGION } from '@jobs/contracts';

// Datos generales del sitio (nombre configurable por NEXT_PUBLIC_APP_NAME).
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? 'ChambaPro';

/** Dónde empezó la plataforma (texto institucional). La zona del visitante vive en features/region. */
export const LAUNCH_REGION_LABEL = `${LAUNCH_REGION.province.name}, ${LAUNCH_REGION.department.name}`;
