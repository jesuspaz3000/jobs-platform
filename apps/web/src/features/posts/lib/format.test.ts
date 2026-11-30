import { describe, expect, it } from 'vitest';
import { expiryLabel, placeLabel, publishedLabel, startLabel } from './format';

// 28 nov 2026, 10:00 en Lima (UTC-5).
const now = new Date('2026-11-28T15:00:00Z');

describe('fechas de avisos (hora de Lima)', () => {
  it('publicado: hoy, ayer, hace días y fecha corta', () => {
    expect(publishedLabel('2026-11-28T06:00:00Z', now)).toBe('Hoy'); // 1:00 en Lima
    expect(publishedLabel('2026-11-28T04:00:00Z', now)).toBe('Ayer'); // 23:00 del 27 en Lima
    expect(publishedLabel('2026-11-25T15:00:00Z', now)).toBe('Hace 3 días');
    expect(publishedLabel('2026-11-12T15:00:00Z', now)).toMatch(/12/);
  });

  it('inicio: ya empezó o la fecha', () => {
    expect(startLabel(null, now)).toBeNull();
    expect(startLabel('2026-11-28', now)).toBe('Empieza ya');
    expect(startLabel('2026-12-03', now)).toMatch(/^Empieza el .*3/);
  });

  it('vencimiento', () => {
    expect(expiryLabel('2026-11-27T15:00:00Z', now)).toBe('Venció');
    expect(expiryLabel('2026-11-29T15:00:00Z', now)).toBe('Vence mañana');
    expect(expiryLabel('2026-12-10T15:00:00Z', now)).toBe('Vence en 12 días');
  });

  it('lugar sin repetir el nombre de la capital', () => {
    expect(placeLabel({ districtName: 'Camaná', provinceName: 'Camaná' })).toBe('Camaná');
    expect(placeLabel({ districtName: 'Quilca', provinceName: 'Camaná' })).toBe('Quilca, Camaná');
  });
});
