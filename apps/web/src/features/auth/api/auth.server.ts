import 'server-only';

import { cache } from 'react';
import type { MeResponse } from '@jobs/contracts';
import { ApiError } from '@/lib/http';
import { getServerHttp } from '@/lib/http/server';

/**
 * Usuario de la sesión, leído en el servidor. null = sin sesión o sesión vencida.
 * Lee cookies: usarlo dentro de <Suspense>. `cache`: una sola consulta a la API por request
 * aunque lo pidan el layout raíz y el de /admin.
 */
export const getServerMe = cache(async (): Promise<MeResponse | null> => {
  const http = await getServerHttp();
  try {
    return await http.get<MeResponse>('/auth/me');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});
