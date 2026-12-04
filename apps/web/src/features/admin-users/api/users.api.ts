import type { AdminCreateUserInput, AdminCreateUserResponse, AdminUserRoleInput, PasswordLinkResponse, UserStatus } from '@jobs/contracts';
import { http } from '@/lib/http';

export const adminUsersApi = {
  setStatus: (id: number, status: UserStatus) => http.patch<void>(`/admin/users/${id}/status`, { status }),
  create: (input: AdminCreateUserInput) => http.post<AdminCreateUserResponse>('/admin/users', input),
  setRole: (id: number, input: AdminUserRoleInput) => http.patch<void>(`/admin/users/${id}/role`, input),
  passwordLink: (id: number) => http.post<PasswordLinkResponse>(`/admin/users/${id}/password-link`),
};
