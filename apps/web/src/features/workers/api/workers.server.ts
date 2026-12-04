import 'server-only';

import type { WorkerListQuery, WorkerListResponse } from '@jobs/contracts';
import { getServerHttp } from '@/lib/http/server';

const flag = (value: boolean | undefined) => (value ? '1' : undefined);

/** Directorio público. Lee cookies: usar dentro de <Suspense>. */
export async function getWorkers({ tools, photos, ad, ...query }: WorkerListQuery): Promise<WorkerListResponse> {
  const http = await getServerHttp();
  return http.get<WorkerListResponse>('/workers', { ...query, tools: flag(tools), photos: flag(photos), ad: flag(ad) });
}
