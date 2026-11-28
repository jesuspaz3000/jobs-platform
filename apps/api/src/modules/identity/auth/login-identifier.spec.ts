import { parseLoginIdentifier } from './login-identifier.js';

describe('parseLoginIdentifier', () => {
  it('reconoce el celular en sus formas habituales y lo normaliza a E.164', () => {
    for (const raw of ['987654321', '987 654 321', '+51 987-654-321', '51987654321']) {
      expect(parseLoginIdentifier(raw)).toEqual({ kind: 'phone', value: '+51987654321' });
    }
  });

  it('reconoce el correo y lo pasa a minúsculas', () => {
    expect(parseLoginIdentifier(' Juan.Perez@Gmail.com ')).toEqual({ kind: 'email', value: 'juan.perez@gmail.com' });
  });

  it('devuelve null si no es un celular ni un correo válido', () => {
    expect(parseLoginIdentifier('12345')).toBeNull();
    expect(parseLoginIdentifier('887654321')).toBeNull(); // los celulares empiezan con 9
    expect(parseLoginIdentifier('juan@')).toBeNull();
  });
});
