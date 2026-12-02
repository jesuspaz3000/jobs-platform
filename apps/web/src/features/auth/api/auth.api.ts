import type { ChangeEmailInput, ForgotPasswordInput, LoginInput, MeResponse, RegisterInput, ResetPasswordInput } from '@jobs/contracts';
import { http } from '@/lib/http';

// Autenticación desde el navegador (Client Components). La cookie httpOnly la maneja la API.
export const authApi = {
  register: (body: RegisterInput) => http.post<MeResponse>('/auth/register', body),
  login: (body: LoginInput) => http.post<MeResponse>('/auth/login', body),
  forgotPassword: (body: ForgotPasswordInput) => http.post<void>('/auth/forgot-password', body),
  resetPassword: (body: ResetPasswordInput) => http.post<void>('/auth/reset-password', body),
  changeEmail: (body: ChangeEmailInput) => http.put<MeResponse>('/auth/email', body),
  logout: () => http.post<void>('/auth/logout'),
  me: () => http.get<MeResponse>('/auth/me'),
};
