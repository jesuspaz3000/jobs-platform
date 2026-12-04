'use client';

import Pagination from '@mui/material/Pagination';
import PaginationItem from '@mui/material/PaginationItem';
import Link from '@/components/ui/Link';
import { type WorkerFiltersValue, workersHref } from '../lib/query';

/** Páginas como links (se pueden abrir en otra pestaña y los buscadores las siguen). */
export default function WorkerPagination({ filters, page, totalPages }: { filters: WorkerFiltersValue; page: number; totalPages: number }) {
  if (totalPages <= 1) return null;
  return (
    <Pagination
      page={page}
      count={totalPages}
      shape="rounded"
      sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}
      renderItem={(item) => <PaginationItem component={Link} href={workersHref(filters, item.page ?? 1)} {...item} />}
    />
  );
}
