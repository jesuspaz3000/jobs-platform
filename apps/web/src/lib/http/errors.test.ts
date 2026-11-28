import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { toApiError } from './errors';

const axiosError = (status: number, message: string | string[]) =>
  new AxiosError('fail', 'ERR', undefined, undefined, {
    status,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { statusCode: status, message },
  });

describe('toApiError', () => {
  it('"campo: mensaje" de validación va al campo (rutas con puntos incluidas)', () => {
    const error = toApiError(axiosError(400, ['title: Título muy corto', 'images.2.size: Foto muy pesada']));
    expect(error.fieldErrors).toEqual({ title: 'Título muy corto', 'images.2.size': 'Foto muy pesada' });
    expect(error.message).toBe('Revisa los campos marcados');
  });

  it('un conflicto 409 de un campo también va al campo', () => {
    const error = toApiError(axiosError(409, 'phone: Ya existe una cuenta con ese celular'));
    expect(error.fieldErrors).toEqual({ phone: 'Ya existe una cuenta con ese celular' });
  });

  it('un mensaje normal con dos puntos se muestra completo, no como error de campo', () => {
    const message = 'El aviso ya está cerrado: publica uno nuevo';
    const error = toApiError(axiosError(400, message));
    expect(error.fieldErrors).toEqual({});
    expect(error.message).toBe(message);
  });
});
