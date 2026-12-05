import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import FreshOnNavigation from '@/components/providers/FreshOnNavigation';
import { routes } from '@/config/routes';
import { MyPosts } from '@/features/posts';
import { getMyPosts } from '@/features/posts/api/posts.server';

export const metadata: Metadata = { title: 'Mis avisos', robots: { index: false } };

// ?interests={id}: abre la lista de interesados de ese aviso (link de la notificación).
async function MyPostsLoader({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [posts, params] = await Promise.all([getMyPosts(), searchParams]);
  const openInterests = Number(params.interests) || undefined;
  if (!posts) redirect(`${routes.login}?next=${encodeURIComponent(routes.myPosts)}`);
  return (
    <FreshOnNavigation>
      <MyPosts initial={posts} openInterests={openInterests} />
    </FreshOnNavigation>
  );
}

export default function MyPostsPage({ searchParams }: PageProps<'/account/jobs'>) {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Suspense
        fallback={
          <Box sx={{ py: 12, display: 'grid', placeItems: 'center' }}>
            <CircularProgress aria-label="Cargando tus avisos" />
          </Box>
        }
      >
        <MyPostsLoader searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
