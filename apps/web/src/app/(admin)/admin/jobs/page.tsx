import { Suspense } from 'react';
import type { Metadata } from 'next';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { adminPostListQuerySchema } from '@jobs/contracts';
import { AdminPosts } from '@/features/posts';
import { getAdminPosts } from '@/features/posts/api/posts.server';

export const metadata: Metadata = { title: 'Avisos' };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// Moderación de avisos. Filtros en la URL (?status=&q=&page=).
async function AdminPostsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const query = adminPostListQuerySchema.parse({ status: first(params.status), q: first(params.q), page: first(params.page) });
  const data = await getAdminPosts(query);
  return <AdminPosts data={data} filters={{ status: query.status, q: query.q, page: query.page }} />;
}

export default function AdminPostsPage({ searchParams }: PageProps<'/admin/jobs'>) {
  return (
    <Suspense
      fallback={
        <Box sx={{ py: 12, display: 'grid', placeItems: 'center' }}>
          <CircularProgress aria-label="Cargando avisos" />
        </Box>
      }
    >
      <AdminPostsContent searchParams={searchParams} />
    </Suspense>
  );
}
