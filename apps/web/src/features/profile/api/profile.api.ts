import type {
  MediaResponse,
  MyProfileResponse,
  PortfolioItemInput,
  SetProfileTradesInput,
  UpdateProfileInput,
} from '@jobs/contracts';
import { http } from '@/lib/http';
import { compressImage } from '../lib/compress-image';

// Perfil de trabajo del usuario con sesión. Cada operación devuelve el perfil completo.
export const profileApi = {
  get: () => http.get<MyProfileResponse>('/me/profile'),
  update: (input: UpdateProfileInput) => http.patch<MyProfileResponse>('/me/profile', input),
  setTrades: (input: SetProfileTradesInput) => http.put<MyProfileResponse>('/me/profile/trades', input),
  addWork: (input: PortfolioItemInput) => http.post<MyProfileResponse>('/me/portfolio', input),
  updateWork: (id: number, input: PortfolioItemInput) => http.put<MyProfileResponse>(`/me/portfolio/${id}`, input),
  deleteWork: (id: number) => http.delete<MyProfileResponse>(`/me/portfolio/${id}`),

  /** Comprime la foto en el navegador y la sube. */
  uploadPhoto: async (file: File): Promise<MediaResponse> => {
    const blob = await compressImage(file);
    const form = new FormData();
    form.append('file', blob, 'foto.jpg');
    return http.upload<MediaResponse>('/media', form);
  },
};
