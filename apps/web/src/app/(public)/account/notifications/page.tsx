import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import FreshOnNavigation from '@/components/providers/FreshOnNavigation';
import { routes } from '@/config/routes';
import { NotificationList } from '@/features/notifications';
import { getMyNotifications } from '@/features/notifications/api/notifications.server';

export const metadata: Metadata = { title: 'Notificaciones', robots: { index: false } };

async function NotificationsLoader() {
  const data = await getMyNotifications();
  if (!data) redirect(`${routes.login}?next=${encodeURIComponent(routes.notifications)}`);
  return (
    <FreshOnNavigation>
      <NotificationList initial={data} />
    </FreshOnNavigation>
  );
}

export default function NotificationsPage() {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
      <Suspense
        fallback={
          <Box sx={{ py: 12, display: 'grid', placeItems: 'center' }}>
            <CircularProgress aria-label="Cargando notificaciones" />
          </Box>
        }
      >
        <NotificationsLoader />
      </Suspense>
    </Container>
  );
}
