import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import { postIdSchema } from '@jobs/contracts';
import FreshOnNavigation from '@/components/providers/FreshOnNavigation';
import { routes } from '@/config/routes';
import { getServerMe } from '@/features/auth/api/auth.server';
import { PostForm } from '@/features/posts';
import { getPost } from '@/features/posts/api/posts.server';

export const metadata: Metadata = { title: 'Editar aviso' };

// Editar un aviso propio. A los demás (y sin sesión) les responde como si no existiera.
async function EditPostContent({ params }: { params: Promise<{ id: string }> }) {
  const parsed = postIdSchema.safeParse((await params).id);
  if (!parsed.success) notFound();
  const me = await getServerMe().catch(() => null);
  if (!me) redirect(`${routes.login}?next=${encodeURIComponent(routes.editPost(parsed.data))}`);
  const post = await getPost(parsed.data);
  if (!post || post.author.id !== me.user.id) notFound();
  // Dado de baja por moderación: ya no se edita (el detalle explica por qué).
  if (post.status === 'HIDDEN') redirect(routes.post(post.id));
  return (
    <FreshOnNavigation>
      <PostForm post={post} />
    </FreshOnNavigation>
  );
}

export default function EditPostPage({ params }: PageProps<'/jobs/[id]/edit'>) {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
      <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '2rem', md: '2.5rem' }, mb: 3 }}>
        Editar aviso
      </Typography>
      <Suspense>
        <EditPostContent params={params} />
      </Suspense>
    </Container>
  );
}
