import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import { postTypeSchema } from '@jobs/contracts';
import FreshOnNavigation from '@/components/providers/FreshOnNavigation';
import { routes } from '@/config/routes';
import { getServerMe } from '@/features/auth/api/auth.server';
import { PostForm } from '@/features/posts';
import { getServerProfile } from '@/features/profile/api/profile.server';

export const metadata: Metadata = { title: 'Publicar aviso' };

// Publicar un aviso (requiere sesión: el proxy lo chequea y aquí se confirma con la API).
async function NewPostContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [me, profile, params] = await Promise.all([getServerMe().catch(() => null), getServerProfile().catch(() => null), searchParams]);
  const type = postTypeSchema.safeParse(params.type);
  if (!me) redirect(`${routes.login}?next=${encodeURIComponent(routes.newPost)}`);
  return (
    <FreshOnNavigation>
      <PostForm
        initialType={type.success ? type.data : undefined}
        // Quien oculta su WhatsApp en su perfil arranca sin mostrarlo.
        initialContactMode={profile?.showWhatsapp === false ? 'INTEREST' : 'WHATSAPP'}
      />
    </FreshOnNavigation>
  );
}

export default function NewPostPage({ searchParams }: PageProps<'/jobs/new'>) {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
      <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '2rem', md: '2.5rem' } }}>
        Publicar aviso
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 0.5, mb: 3 }}>Gratis. Lo llenas en un par de minutos desde el celular.</Typography>
      <Suspense>
        <NewPostContent searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
