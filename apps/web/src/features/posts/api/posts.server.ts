import 'server-only';

import { cache } from 'react';
import type { AdminPostListQuery, AdminPostListResponse, PostListQuery, PostListResponse, PostResponse } from '@jobs/contracts';
import { ApiError } from '@/lib/http';
import { getServerHttp } from '@/lib/http/server';

/** Listado público con filtros. Lee cookies (sesión): usar dentro de <Suspense>. */
export async function getPosts(query: Partial<PostListQuery>): Promise<PostListResponse> {
  const http = await getServerHttp();
  return http.get<PostListResponse>('/posts', query);
}

/**
 * Detalle. null = no existe o no está visible para quien mira. `cache`: la metadata (vista previa
 * del link) y la página lo piden en el mismo request y se consulta una sola vez.
 */
export const getPost = cache(async (id: number): Promise<PostResponse | null> => {
  const http = await getServerHttp();
  try {
    return await http.get<PostResponse>(`/posts/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
});

/** "Mis avisos". null = sin sesión. */
export async function getMyPosts(): Promise<PostResponse[] | null> {
  const http = await getServerHttp();
  try {
    return await http.get<PostResponse[]>('/me/posts');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

/** Moderación (solo administradores; el layout de /admin ya lo verifica). */
export async function getAdminPosts(query: Partial<AdminPostListQuery>): Promise<AdminPostListResponse> {
  const http = await getServerHttp();
  return http.get<AdminPostListResponse>('/admin/posts', query);
}
