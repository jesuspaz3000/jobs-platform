import 'server-only';

import type { AdminOverview } from '@jobs/contracts';
import { getServerHttp } from '@/lib/http/server';

/** Inicio del panel (equipo; el layout de /admin ya lo verifica). */
export async function getOverview(): Promise<AdminOverview> {
  const http = await getServerHttp();
  return http.get<AdminOverview>('/admin/overview');
}
