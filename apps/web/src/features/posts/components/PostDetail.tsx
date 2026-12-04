'use client';

import { useSearchParams } from 'next/navigation';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import EditIcon from '@mui/icons-material/Edit';
import { payLabel, type PostResponse } from '@jobs/contracts';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';
import { publishedLabel } from '../lib/format';
import { ownerStatus } from '../lib/status';
import PostPhotos from './PostPhotos';
import PostContact from './PostContact';
import { PostAuthorBox, PostFacts, SafetyTip } from './PostSections';
import PostTypeChip from './PostTypeChip';

/** Página del aviso: fotos, condiciones, contacto y quién lo publicó. */
export default function PostDetail({ post, isOwner }: { post: PostResponse; isOwner: boolean }) {
  const justPublished = useSearchParams().get('published') === '1';
  const status = ownerStatus(post);

  return (
    <>
      {isOwner && (
        <Alert
          severity={justPublished ? 'success' : status.severity}
          sx={{ mb: 3, alignItems: 'center', '& .MuiAlert-action': { pt: 0 } }}
          action={
            <Stack direction="row" spacing={1}>
              {post.status !== 'HIDDEN' && (
                <Button component={Link} href={routes.editPost(post.id)} color="inherit" size="small" startIcon={<EditIcon />}>
                  Editar
                </Button>
              )}
              <Button component={Link} href={routes.myPosts} color="inherit" size="small">
                Mis avisos
              </Button>
            </Stack>
          }
        >
          {justPublished && <AlertTitle>¡Aviso publicado!</AlertTitle>}
          {justPublished ? 'Compártelo por WhatsApp o Facebook para que llegue a más gente.' : status.text}
        </Alert>
      )}

      <Grid container spacing={{ xs: 3, md: 4 }}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <PostTypeChip type={post.type} />
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Publicado: {publishedLabel(post.createdAt).toLowerCase()}
            </Typography>
          </Stack>
          <Typography variant="h3" component="h1" sx={{ mt: 1.5, fontSize: { xs: '1.9rem', md: '2.4rem' }, lineHeight: 1.1 }}>
            {post.title}
          </Typography>
          <Typography sx={{ mt: 1, fontSize: '1.35rem', fontWeight: 800, color: 'warning.main' }}>{payLabel(post)}</Typography>

          {post.images.length > 0 && (
            <Box sx={{ mt: 3 }}>
              <PostPhotos images={post.images} title={post.title} />
            </Box>
          )}

          <Box sx={{ mt: 3 }}>
            <PostFacts post={post} />
          </Box>

          <Typography variant="h5" component="h2" sx={{ mt: 4, mb: 1.5 }}>
            Detalles
          </Typography>
          <Typography sx={{ whiteSpace: 'pre-line' }}>{post.description}</Typography>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Box sx={{ position: { md: 'sticky' }, top: { md: 96 } }}>
            <Card sx={{ p: 2.5 }}>
              <PostContact post={post} />
              <Divider sx={{ my: 2.5 }} />
              <PostAuthorBox author={post.author} />
            </Card>
            <Box sx={{ mt: 2 }}>
              <SafetyTip />
            </Box>
          </Box>
        </Grid>
      </Grid>
    </>
  );
}
