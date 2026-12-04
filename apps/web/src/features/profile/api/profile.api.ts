import type {
  ContactResponse,
  MyProfileResponse,
  PortfolioItemInput,
  SetProfileTradesInput,
  UpdateProfileInput,
} from '@jobs/contracts';
import { http } from '@/lib/http';
import { uploadPhoto } from '@/lib/images/upload-photo';

// Perfil de trabajo del usuario con sesión. Cada operación devuelve el perfil completo.
export const profileApi = {
  get: () => http.get<MyProfileResponse>('/me/profile'),
  /** WhatsApp de un perfil público (con sesión). */
  contact: (userId: number) => http.post<ContactResponse>(`/profiles/${userId}/contact`),
  update: (input: UpdateProfileInput) => http.patch<MyProfileResponse>('/me/profile', input),
  setTrades: (input: SetProfileTradesInput) => http.put<MyProfileResponse>('/me/profile/trades', input),
  addWork: (input: PortfolioItemInput) => http.post<MyProfileResponse>('/me/portfolio', input),
  updateWork: (id: number, input: PortfolioItemInput) => http.put<MyProfileResponse>(`/me/portfolio/${id}`, input),
  deleteWork: (id: number) => http.delete<MyProfileResponse>(`/me/portfolio/${id}`),

  /** Comprime la foto en el navegador y la sube. */
  uploadPhoto,
};
