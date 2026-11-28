import type { LoginInput, MeResponse, RegisterInput } from '@jobs/contracts';
import { http } from '@/lib/http';

// Autenticación desde el navegador (Client Components). La cookie httpOnly la maneja la API.
export const authApi = {
  register: (body: RegisterInput) => http.post<MeResponse>('/auth/register', body),
  login: (body: LoginInput) => http.post<MeResponse>('/auth/login', body),
  logout: () => http.post<void>('/auth/logout'),
  me: () => http.get<MeResponse>('/auth/me'),
};
