import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import { payLabel, postIdSchema, POST_TYPES } from '@jobs/contracts';
import { getServerMe } from '@/features/auth/api/auth.server';
import { PostDetail } from '@/features/posts';
import { getPost } from '@/features/posts/api/posts.server';
import { mediaSrc } from '@/lib/media';

async function loadPost(params: Promise<{ id: string }>) {
  const parsed = postIdSchema.safeParse((await params).id);
  return parsed.success ? getPost(parsed.data) : null;
}

// Título, resumen y foto para la vista previa al compartir el link (WhatsApp, Facebook).
export async function generateMetadata({ params }: PageProps<'/jobs/[id]'>): Promise<Metadata> {
  const post = await loadPost(params);
  if (!post) return { title: 'Aviso no encontrado' };
  const title = `${POST_TYPES[post.type]}: ${post.title}`;
  const description = `${post.trades.map((t) => t.name).join(', ')} · ${post.districtName} · ${payLabel(post)}`;
  const image = mediaSrc(post.cover?.url);
  return {
    title,
    description,
    openGraph: { title, description, type: 'article', ...(image && { images: [image] }) },
  };
}

async function PostContent({ params }: { params: Promise<{ id: string }> }) {
  const [post, me] = await Promise.all([loadPost(params), getServerMe().catch(() => null)]);
  if (!post) notFound();
  return <PostDetail post={post} isOwner={me?.user.id === post.author.id} />;
}

export default function PostPage({ params }: PageProps<'/jobs/[id]'>) {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Suspense
        fallback={
          <Box sx={{ py: 12, display: 'grid', placeItems: 'center' }}>
            <CircularProgress aria-label="Cargando aviso" />
          </Box>
        }
      >
        <PostContent params={params} />
      </Suspense>
    </Container>
  );
}
