'use client';

import Pagination from '@mui/material/Pagination';
import PaginationItem from '@mui/material/PaginationItem';
import Link from '@/components/ui/Link';
import { type PostFiltersValue, postsHref } from '../lib/query';

/** Páginas como links (se pueden abrir en otra pestaña y los buscadores las siguen). */
export default function PostPagination({ filters, page, totalPages }: { filters: PostFiltersValue; page: number; totalPages: number }) {
  if (totalPages <= 1) return null;
  return (
    <Pagination
      page={page}
      count={totalPages}
      shape="rounded"
      sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}
      renderItem={(item) => <PaginationItem component={Link} href={postsHref(filters, item.page ?? 1)} {...item} />}
    />
  );
}
