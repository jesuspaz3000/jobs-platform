const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

export type LatLng = { lat: number; lng: number };

/** Distancia en km entre dos puntos (fórmula de haversine: suficiente para elegir provincia). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** El elemento más cercano al punto, con su distancia; null si la lista está vacía. */
export function nearest<T extends LatLng>(point: LatLng, items: T[]): { item: T; distanceKm: number } | null {
  let best: { item: T; distanceKm: number } | null = null;
  for (const item of items) {
    const d = distanceKm(point, item);
    if (!best || d < best.distanceKm) best = { item, distanceKm: d };
  }
  return best;
}
