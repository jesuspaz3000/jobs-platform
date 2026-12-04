import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { isStaff } from '@jobs/contracts';
import AdminShell from '@/components/layout/AdminShell';
import { routes } from '@/config/routes';
import { getServerMe } from '@/features/auth/api/auth.server';

export const metadata: Metadata = {
  title: { default: 'Panel administrativo', template: '%s | Admin' },
  robots: { index: false, follow: false },
};

// Panel administrativo (MODERATOR y ADMIN): moderación de avisos, usuarios y catálogo de oficios.
// El proxy solo mira que exista la cookie; aquí se valida de verdad contra la API.
async function AdminGate({ children }: { children: React.ReactNode }) {
  const me = await getServerMe();
  if (!me) redirect(`${routes.login}?next=${encodeURIComponent(routes.admin.home)}`);
  // Un usuario normal ve un 404: no se revela que el panel existe.
  if (!isStaff(me.user.role)) notFound();
  return <AdminShell user={me.user}>{children}</AdminShell>;
}

export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  return (
    // Suspense: AdminGate lee la cookie de sesión (dato por request).
    <Suspense
      fallback={
        <Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}>
          <CircularProgress aria-label="Cargando panel" />
        </Box>
      }
    >
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
