import type { ApiErrorBody } from '@jobs/contracts';
import { isAxiosError } from 'axios';

const FIELD_STATUSES = new Set([400, 409]);
const FIELD_PATH = /^[A-Za-z_]\w*(\.\w+)*$/;

/** Único tipo de error que ven las features (nunca un AxiosError). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Errores de validación por campo: { email: 'Email inválido' } */
    readonly fieldErrors: Record<string, string> = {},
    readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!isAxiosError(error)) return new ApiError(0, 'Ocurrió un error inesperado');
  if (!error.response) return new ApiError(0, 'No se pudo conectar con el servidor');

  const { status } = error.response;
  const body = error.response.data as Partial<ApiErrorBody> | undefined;
  const messages = Array.isArray(body?.message) ? body.message : body?.message ? [body.message] : [];

  // La API responde los errores de validación como "campo: mensaje" (campo = ruta, ej. images.2.size).
  // Un mensaje normal con dos puntos ("El aviso ya está cerrado: …") no es de un campo.
  const fieldErrors: Record<string, string> = {};
  const general: string[] = [];
  for (const message of messages) {
    const separator = message.indexOf(': ');
    const field = separator > 0 ? message.slice(0, separator) : '';
    // 400 = validación; 409 = conflicto de un campo concreto ("phone: Ya existe una cuenta con ese celular").
    if (FIELD_STATUSES.has(status) && FIELD_PATH.test(field)) fieldErrors[field] ??= message.slice(separator + 2);
    else general.push(message);
  }

  const fallback = Object.keys(fieldErrors).length > 0 ? 'Revisa los campos marcados' : 'Ocurrió un error inesperado';
  return new ApiError(status, general[0] ?? fallback, fieldErrors, body?.errorCode);
}
