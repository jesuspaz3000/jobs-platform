import { payLabel, suggestedPayPeriod } from '@jobs/contracts';
import { describe, expect, it } from 'vitest';

describe('modalidad de pago', () => {
  it('texto de cada modalidad', () => {
    expect(payLabel({ payPeriod: 'CONTRACT', payAmount: null })).toBe('Por contrato · a cotizar');
    expect(payLabel({ payPeriod: 'CONTRACT', payAmount: 15000 })).toMatch(/^Contrato: S\/ 15.000 aprox\.$|^Contrato: S\/ 15,000 aprox\.$/);
    expect(payLabel({ payPeriod: 'DAY', payAmount: 90 })).toBe('Jornal: S/ 90 por día');
    expect(payLabel({ payPeriod: 'WEEK', payAmount: 600 })).toBe('Sueldo: S/ 600 por semana');
    expect(payLabel({ payPeriod: 'MONTH', payAmount: 2400 })).toMatch(/^Sueldo: S\/ 2.400 al mes$|^Sueldo: S\/ 2,400 al mes$/);
    expect(payLabel({ payPeriod: 'NEGOTIABLE', payAmount: null })).toBe('A tratar');
  });

  it('sugerencia según el oficio', () => {
    expect(suggestedPayPeriod('maestro-de-obra')).toBe('CONTRACT');
    expect(suggestedPayPeriod('contratista')).toBe('CONTRACT');
    expect(suggestedPayPeriod('ayudante')).toBe('DAY');
    expect(suggestedPayPeriod('operario')).toBe('WEEK');
    expect(suggestedPayPeriod(undefined)).toBe('CONTRACT');
  });
});
