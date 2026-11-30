import type {
  AdminPostListQuery,
  AdminPostListResponse,
  AdminPostStatusInput,
  MyPostStatusInput,
  PostInput,
  PostResponse,
} from '@jobs/contracts';
import { http } from '@/lib/http';
import { uploadPhoto } from '@/lib/images/upload-photo';

// Avisos desde el navegador: "Mis avisos" y moderación. El listado y el detalle se leen en el servidor.
export const postsApi = {
  /** Detalle (panel derecho del listado, al elegir otro aviso). */
  get: (id: number) => http.get<PostResponse>(`/posts/${id}`),
  create: (input: PostInput) => http.post<PostResponse>('/me/posts', input),
  update: (id: number, input: PostInput) => http.put<PostResponse>(`/me/posts/${id}`, input),
  setStatus: (id: number, status: MyPostStatusInput['status']) => http.patch<PostResponse>(`/me/posts/${id}/status`, { status }),
  renew: (id: number) => http.post<PostResponse>(`/me/posts/${id}/renew`),
  remove: (id: number) => http.delete<void>(`/me/posts/${id}`),
  uploadPhoto,
};

export const adminPostsApi = {
  list: (query: Partial<AdminPostListQuery>) => http.get<AdminPostListResponse>('/admin/posts', query),
  setStatus: (id: number, status: AdminPostStatusInput['status']) => http.patch<PostResponse>(`/admin/posts/${id}/status`, { status }),
};
