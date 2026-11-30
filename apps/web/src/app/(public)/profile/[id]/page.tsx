import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import { profileIdSchema } from '@jobs/contracts';
import FreshOnNavigation from '@/components/providers/FreshOnNavigation';
import { PublicProfileView } from '@/features/profile';
import { getServerMe } from '@/features/auth/api/auth.server';
import { getPublicProfile, getServerProfile } from '@/features/profile/api/profile.server';
import { mediaSrc } from '@/lib/media';

async function loadProfile(params: Promise<{ id: string }>) {
  const parsed = profileIdSchema.safeParse((await params).id);
  return parsed.success ? getPublicProfile(parsed.data) : null;
}

// Título y foto para la vista previa al compartir el link (WhatsApp, Facebook).
export async function generateMetadata({ params }: PageProps<'/profile/[id]'>): Promise<Metadata> {
  const profile = await loadProfile(params);
  if (!profile) return { title: 'Perfil no encontrado' };
  const name = `${profile.firstName} ${profile.lastName}`;
  const description =
    profile.headline ?? (profile.trades.length ? profile.trades.map((t) => t.name).join(', ') : 'Perfil de trabajo en construcción');
  const image = mediaSrc(profile.avatar?.url) ?? mediaSrc(profile.portfolio[0]?.images[0]?.url);
  return {
    title: name,
    description,
    openGraph: { title: name, description, type: 'profile', ...(image && { images: [image] }) },
  };
}

async function ProfileContent({ params }: { params: Promise<{ id: string }> }) {
  const [profile, me] = await Promise.all([loadProfile(params), getServerMe().catch(() => null)]);
  if (!profile) notFound();
  // El dueño ve su perfil igual que un cliente, pero con "Editar" en cada parte.
  const editable = me?.user.id === profile.id ? await getServerProfile() : null;
  return (
    <FreshOnNavigation>
      <PublicProfileView profile={profile} editable={editable} />
    </FreshOnNavigation>
  );
}

export default function PublicProfilePage({ params }: PageProps<'/profile/[id]'>) {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
      <Suspense
        fallback={
          <Box sx={{ py: 12, display: 'grid', placeItems: 'center' }}>
            <CircularProgress aria-label="Cargando perfil" />
          </Box>
        }
      >
        <ProfileContent params={params} />
      </Suspense>
    </Container>
  );
}
