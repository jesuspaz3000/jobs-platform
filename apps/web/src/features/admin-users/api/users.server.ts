import 'server-only';

import type { AdminUserListQuery, AdminUserListResponse } from '@jobs/contracts';
import { getServerHttp } from '@/lib/http/server';

/** Usuarios (solo administradores; el layout de /admin ya lo verifica). */
export async function getAdminUsers(query: Partial<AdminUserListQuery>): Promise<AdminUserListResponse> {
  const http = await getServerHttp();
  return http.get<AdminUserListResponse>('/admin/users', query);
}
