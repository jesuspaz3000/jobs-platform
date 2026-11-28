import { regionSchema, type RegionResponse } from '@jobs/contracts';

// Cookies de la zona: las escribe el navegador (store.ts) y las lee el servidor (initial-state).
export const REGION_COOKIE = 'chambapro_region';
/** "Ahora no" en el diálogo de bienvenida (30 días). */
export const REGION_SKIP_COOKIE = 'chambapro_region_skip';

/** Zona guardada en la cookie; null si no hay o si el valor es inválido (cookie vieja o manipulada). */
export function parseRegionCookie(raw: string | undefined): RegionResponse | null {
  if (!raw) return null;
  for (const value of [raw, safeDecode(raw)]) {
    try {
      const parsed = regionSchema.safeParse(JSON.parse(value));
      if (parsed.success) return parsed.data;
    } catch {
      // probar la siguiente forma
    }
  }
  return null;
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
