import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import FreshOnNavigation from '@/components/providers/FreshOnNavigation';
import { routes } from '@/config/routes';
import { ProfileEditor } from '@/features/profile';
import { getServerProfile } from '@/features/profile/api/profile.server';

export const metadata: Metadata = { title: 'Mi perfil de trabajo', robots: { index: false } };

// El perfil se lee en el servidor: la página llega ya con los datos (sin parpadeos).
async function ProfileLoader() {
  const profile = await getServerProfile();
  if (!profile) redirect(`${routes.login}?next=${encodeURIComponent(routes.profile)}`);
  return (
    <FreshOnNavigation>
      <ProfileEditor initial={profile} />
    </FreshOnNavigation>
  );
}

export default function ProfilePage() {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Suspense
        fallback={
          <Box sx={{ py: 12, display: 'grid', placeItems: 'center' }}>
            <CircularProgress aria-label="Cargando tu perfil" />
          </Box>
        }
      >
        <ProfileLoader />
      </Suspense>
    </Container>
  );
}
