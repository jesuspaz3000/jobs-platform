import { Suspense } from 'react';
import type { Metadata } from 'next';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { adminUserListQuerySchema } from '@jobs/contracts';
import { AdminUsers } from '@/features/admin-users';
import { getAdminUsers } from '@/features/admin-users/api/users.server';

export const metadata: Metadata = { title: 'Usuarios' };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// Filtros en la URL (?status=&role=&q=&page=&pageSize=).
async function AdminUsersContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const query = adminUserListQuerySchema.parse({
    status: first(params.status),
    role: first(params.role),
    q: first(params.q),
    page: first(params.page),
    pageSize: first(params.pageSize),
  });
  const data = await getAdminUsers(query);
  return <AdminUsers data={data} />;
}

export default function AdminUsersPage({ searchParams }: PageProps<'/admin/users'>) {
  return (
    <Suspense
      fallback={
        <Box sx={{ py: 12, display: 'grid', placeItems: 'center' }}>
          <CircularProgress aria-label="Cargando usuarios" />
        </Box>
      }
    >
      <AdminUsersContent searchParams={searchParams} />
    </Suspense>
  );
}
