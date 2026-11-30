'use client';

import { useState } from 'react';
import type { MyProfileResponse } from '@jobs/contracts';
import { ApiError } from '@/lib/http';
import { UnsupportedImageError } from '@/lib/images/compress-image';

/** Mensaje para mostrar de cualquier error (API, foto que no se pudo abrir, red). */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof UnsupportedImageError) return error.message;
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.';
}

/** Guarda un paso del perfil: estado "guardando", error por campo o general, y aviso al terminar. */
export function useStepSave(onSaved: (profile: MyProfileResponse) => void) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const save = async (request: () => Promise<MyProfileResponse>) => {
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      onSaved(await request());
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) setFieldErrors(err.fieldErrors);
      else setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return { saving, error, fieldErrors, setError, save };
}
