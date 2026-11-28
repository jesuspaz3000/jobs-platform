import { distanceKm, nearest } from './geo.js';

const CAMANA = { lat: -16.6242, lng: -72.7113 };
const AREQUIPA = { lat: -16.3989, lng: -71.535 };
const LIMA = { lat: -12.0464, lng: -77.0428 };

describe('geo', () => {
  it('distancia Camaná - Arequipa (~128 km en línea recta)', () => {
    expect(distanceKm(CAMANA, AREQUIPA)).toBeGreaterThan(120);
    expect(distanceKm(CAMANA, AREQUIPA)).toBeLessThan(135);
  });

  it('distancia de un punto a sí mismo es 0', () => {
    expect(distanceKm(LIMA, LIMA)).toBe(0);
  });

  it('nearest elige el más cercano y null con lista vacía', () => {
    const fromAplao = { lat: -16.0761, lng: -72.4917 };
    expect(nearest(fromAplao, [{ ...LIMA, id: 'lima' }, { ...CAMANA, id: 'camana' }])?.item.id).toBe('camana');
    expect(nearest(fromAplao, [])).toBeNull();
  });
});
