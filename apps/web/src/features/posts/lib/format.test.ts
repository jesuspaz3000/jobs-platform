import { describe, expect, it } from 'vitest';
import { contactsLabel, expiryLabel, mentionsPhone, placeLabel, publishedLabel, startLabel } from './format';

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

describe('contacto', () => {
  it('detecta celulares escritos en el texto, no montos ni fechas', () => {
    for (const text of ['llama al 987654321', '+51 987 654 321', '987-654-321.', 'wsp:51987654321']) expect(mentionsPhone(text)).toBe(true);
    for (const text of ['S/ 1500 por semana', '9 de enero de 2026', 'DNI 12345678', 'casa de 120 m2']) expect(mentionsPhone(text)).toBe(false);
  });

  it('resume los contactos para el autor', () => {
    expect(contactsLabel({ contacts: 0, interests: 0, newInterests: 0 })).toBe('Todavía nadie te contactó.');
    expect(contactsLabel({ contacts: 1, interests: 2, newInterests: 1 })).toBe('1 persona pidió tu WhatsApp · 2 interesados.');
  });
});
