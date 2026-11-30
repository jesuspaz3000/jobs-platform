import type { PostListQuery } from '@jobs/contracts';
import { routes } from '@/config/routes';

export type PostFiltersValue = Pick<PostListQuery, 'type' | 'trade' | 'district' | 'province'>;

/**
 * URL del listado con sus filtros (sin la página 1, que es la por defecto).
 * `post`: aviso abierto en el panel derecho (el link se puede compartir tal cual).
 */
export function postsHref(filters: Partial<PostFiltersValue>, page = 1, post?: number): string {
  const params = new URLSearchParams();
  if (filters.type) params.set('type', filters.type);
  if (filters.trade) params.set('trade', filters.trade);
  if (filters.province) params.set('province', filters.province);
  if (filters.district) params.set('district', filters.district);
  if (page > 1) params.set('page', String(page));
  if (post) params.set('post', String(post));
  const query = params.toString();
  return query ? `${routes.posts}?${query}` : routes.posts;
}
