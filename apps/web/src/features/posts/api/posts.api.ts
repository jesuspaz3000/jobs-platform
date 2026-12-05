import type {
  ContactResponse,
  AdminPostListQuery,
  AdminPostListResponse,
  AdminPostStatusInput,
  MyPostStatusInput,
  PostInput,
  PostInterestInput,
  PostInterestRow,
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
  /** WhatsApp del autor (con sesión). */
  contact: (id: number) => http.post<ContactResponse>(`/posts/${id}/contact`),
  addInterest: (id: number, input: PostInterestInput) => http.post<void>(`/posts/${id}/interest`, input),
  withdrawInterest: (id: number) => http.delete<void>(`/posts/${id}/interest`),
  interests: (id: number) => http.get<PostInterestRow[]>(`/me/posts/${id}/interests`),
  markInterestsSeen: (id: number) => http.post<void>(`/me/posts/${id}/interests/seen`),
  /** Le escribí a un interesado: ya no recibe el "ya se cubrió". */
  markInterestContacted: (id: number, userId: number) => http.post<void>(`/me/posts/${id}/interests/${userId}/contacted`),
  uploadPhoto,
};

export const adminPostsApi = {
  list: (query: Partial<AdminPostListQuery>) => http.get<AdminPostListResponse>('/admin/posts', query),
  setStatus: (id: number, status: AdminPostStatusInput['status']) => http.patch<PostResponse>(`/admin/posts/${id}/status`, { status }),
};
