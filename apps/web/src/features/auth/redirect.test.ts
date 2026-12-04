import { describe, expect, it } from 'vitest';
import { afterLoginPath, afterRegisterPath, safeNext, withNext } from './redirect';

describe('safeNext', () => {
  it('acepta rutas internas (con query)', () => {
    expect(safeNext('/jobs/new?type=HIRING')).toBe('/jobs/new?type=HIRING');
  });

  it('rechaza redirecciones a otros sitios y valores vacíos', () => {
    for (const bad of ['https://malo.com', '//malo.com', '/\\malo.com', 'avisos', '', null, undefined]) {
      expect(safeNext(bad)).toBeNull();
    }
  });

  it('no vuelve a las páginas de ingreso/register (evita bucles)', () => {
    expect(safeNext('/login')).toBeNull();
    expect(safeNext('/forgot-password')).toBeNull();
    expect(safeNext('/reset-password')).toBeNull();
    expect(safeNext('/register?next=/admin')).toBeNull();
  });
});

describe('destinos tras autenticarse', () => {
  it('respeta la página que pidió sesión', () => {
    expect(afterLoginPath({ role: 'USER' }, '/account')).toBe('/account');
    expect(afterRegisterPath('/jobs/new')).toBe('/jobs/new');
  });

  it('sin destino: admin al panel, usuario a la landing, registro a completar perfil', () => {
    expect(afterLoginPath({ role: 'ADMIN' }, null)).toBe('/admin');
    expect(afterLoginPath({ role: 'MODERATOR' }, null)).toBe('/admin');
    expect(afterLoginPath({ role: 'USER' }, 'https://malo.com')).toBe('/');
    expect(afterRegisterPath(null)).toBe('/account?welcome=1');
  });

  it('withNext conserva solo destinos seguros', () => {
    expect(withNext('/register', '/jobs/new')).toBe('/register?next=%2Fjobs%2Fnew');
    expect(withNext('/register', '//malo.com')).toBe('/register');
  });
});
