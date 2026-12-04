'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import EditIcon from '@mui/icons-material/Edit';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PlaceIcon from '@mui/icons-material/Place';
import { payLabel, type PostResponse } from '@jobs/contracts';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';
import { useAuthStore } from '@/features/auth';
import { placeLabel, publishedLabel } from '../lib/format';
import { ownerStatus } from '../lib/status';
import PostPhotos from './PostPhotos';
import PostContact from './PostContact';
import { PostAuthorBox, PostFacts, SafetyTip } from './PostSections';
import PostTypeChip from './PostTypeChip';

/** Panel derecho del listado: el aviso elegido completo (fotos, condiciones, detalle y contacto). */
export default function PostPanel({ post, onInterestChange }: { post: PostResponse; onInterestChange?: (interested: boolean) => void }) {
  const isOwner = useAuthStore((s) => s.user?.id === post.author.id);
  const status = ownerStatus(post);

  return (
    <Box sx={{ p: { md: 3, lg: 3.5 } }}>
      {isOwner && (
        <Alert
          severity={status.severity}
          sx={{ mb: 2.5, alignItems: 'center', '& .MuiAlert-action': { pt: 0 } }}
          action={
            post.status !== 'HIDDEN' && (
              <Button component={Link} href={routes.editPost(post.id)} color="inherit" size="small" startIcon={<EditIcon />}>
                Editar
              </Button>
            )
          }
        >
          Es tu aviso. {status.text}
        </Alert>
      )}

      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <PostTypeChip type={post.type} />
        <Typography variant="body2" sx={{ color: 'text.secondary', flexGrow: 1 }}>
          Publicado: {publishedLabel(post.createdAt).toLowerCase()}
        </Typography>
        <Tooltip title="Abrir el aviso en su página">
          <IconButton component={Link} href={routes.post(post.id)} aria-label="Abrir el aviso en su página" size="small">
            <OpenInNewIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>

      <Typography variant="h4" component="h2" sx={{ mt: 1.5, fontSize: { md: '1.8rem', lg: '2rem' }, lineHeight: 1.15 }}>
        {post.title}
      </Typography>
      <Typography sx={{ mt: 1, fontSize: '1.25rem', fontWeight: 800, color: 'warning.main' }}>{payLabel(post)}</Typography>
      <Stack direction="row" spacing={0.5} sx={{ mt: 0.5, alignItems: 'center', color: 'text.secondary' }}>
        <PlaceIcon sx={{ fontSize: 18 }} />
        <Typography sx={{ color: 'inherit' }}>
          {placeLabel(post)}
          {post.locationReference ? ` · ${post.locationReference}` : null}
        </Typography>
      </Stack>

      <Box sx={{ mt: 2.5 }}>
        <PostContact post={post} direction="row" onInterestChange={onInterestChange} />
      </Box>

      {post.images.length > 0 && (
        <Box sx={{ mt: 3 }}>
          <PostPhotos images={post.images} title={post.title} />
        </Box>
      )}

      <Divider sx={{ my: 3 }} />
      <Typography variant="h6" component="h3" sx={{ mb: 2 }}>
        Condiciones
      </Typography>
      <PostFacts post={post} />

      <Typography variant="h6" component="h3" sx={{ mt: 3, mb: 1 }}>
        Detalles
      </Typography>
      <Typography sx={{ whiteSpace: 'pre-line' }}>{post.description}</Typography>

      <Divider sx={{ my: 3 }} />
      <PostAuthorBox author={post.author} />
      <Box sx={{ mt: 3 }}>
        <SafetyTip />
      </Box>
    </Box>
  );
}
