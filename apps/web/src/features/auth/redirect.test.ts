import { describe, expect, it } from 'vitest';
import { afterLoginPath, afterRegisterPath, safeNext, withNext } from './redirect';

describe('safeNext', () => {
  it('acepta rutas internas (con query)', () => {
    expect(safeNext('/avisos/publicar?tipo=HIRING')).toBe('/avisos/publicar?tipo=HIRING');
  });

  it('rechaza redirecciones a otros sitios y valores vacíos', () => {
    for (const bad of ['https://malo.com', '//malo.com', '/\\malo.com', 'avisos', '', null, undefined]) {
      expect(safeNext(bad)).toBeNull();
    }
  });

  it('no vuelve a las páginas de ingreso/registro (evita bucles)', () => {
    expect(safeNext('/ingresar')).toBeNull();
    expect(safeNext('/registro?next=/admin')).toBeNull();
  });
});

describe('destinos tras autenticarse', () => {
  it('respeta la página que pidió sesión', () => {
    expect(afterLoginPath({ role: 'USER' }, '/mi-cuenta')).toBe('/mi-cuenta');
    expect(afterRegisterPath('/avisos/publicar')).toBe('/avisos/publicar');
  });

  it('sin destino: admin al panel, usuario a la landing, registro a completar perfil', () => {
    expect(afterLoginPath({ role: 'ADMIN' }, null)).toBe('/admin');
    expect(afterLoginPath({ role: 'USER' }, 'https://malo.com')).toBe('/');
    expect(afterRegisterPath(null)).toBe('/mi-cuenta?bienvenida=1');
  });

  it('withNext conserva solo destinos seguros', () => {
    expect(withNext('/registro', '/avisos/publicar')).toBe('/registro?next=%2Favisos%2Fpublicar');
    expect(withNext('/registro', '//malo.com')).toBe('/registro');
  });
});
