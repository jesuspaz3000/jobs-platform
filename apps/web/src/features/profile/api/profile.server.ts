import 'server-only';

import { cache } from 'react';
import type { MyProfileResponse, PublicProfileResponse } from '@jobs/contracts';
import { ApiError } from '@/lib/http';
import { getServerHttp } from '@/lib/http/server';

/** Perfil del usuario con sesión, leído en el servidor. null = sin sesión. Usar dentro de <Suspense>. */
export async function getServerProfile(): Promise<MyProfileResponse | null> {
  const http = await getServerHttp();
  try {
    return await http.get<MyProfileResponse>('/me/profile');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

/**
 * Perfil público. null = no existe. `cache`: la metadata (título, foto al compartir) y la
 * página lo piden en el mismo request y se consulta una sola vez.
 */
export const getPublicProfile = cache(async (id: number): Promise<PublicProfileResponse | null> => {
  const http = await getServerHttp();
  try {
    return await http.get<PublicProfileResponse>(`/profiles/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
});
