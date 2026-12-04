import type { WorkerListQuery } from '@jobs/contracts';
import { routes } from '@/config/routes';

export type WorkerFiltersValue = Omit<WorkerListQuery, 'page' | 'pageSize'>;

/** "Limpiar todo": deja la zona, la categoría y el orden. */
export const CLEAR_FILTERS = {
  q: undefined,
  trade: undefined,
  district: undefined,
  years: undefined,
  tools: undefined,
  photos: undefined,
  ad: undefined,
} satisfies Partial<WorkerFiltersValue>;

/** URL del directorio con sus filtros (sin los valores por defecto). */
export function workersHref(filters: Partial<WorkerFiltersValue>, page = 1): string {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.group) params.set('group', filters.group);
  if (filters.trade) params.set('trade', filters.trade);
  if (filters.province) params.set('province', filters.province);
  if (filters.district) params.set('district', filters.district);
  if (filters.years) params.set('years', String(filters.years));
  for (const key of ['tools', 'photos', 'ad'] as const) if (filters[key]) params.set(key, '1');
  if (filters.sort && filters.sort !== 'complete') params.set('sort', filters.sort);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return query ? `${routes.workers}?${query}` : routes.workers;
}
