import 'server-only';

import type { AdminTradeStatsQuery, AdminTradeStatsResponse } from '@jobs/contracts';
import { getServerHttp } from '@/lib/http/server';

/** Oferta y demanda por oficio (equipo; el layout de /admin ya lo verifica). */
export async function getTradeStats(query: Partial<AdminTradeStatsQuery>): Promise<AdminTradeStatsResponse> {
  const http = await getServerHttp();
  return http.get<AdminTradeStatsResponse>('/admin/trades', query);
}
