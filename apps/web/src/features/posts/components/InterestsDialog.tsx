'use client';

import { useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import type { PostInterestRow, PostResponse } from '@jobs/contracts';
import TextLink from '@/components/ui/TextLink';
import { APP_NAME } from '@/config/site';
import { routes } from '@/config/routes';
import { ApiError } from '@/lib/http';
import { mediaSrc } from '@/lib/media';
import { initials } from '@/lib/person';
import { postsApi } from '../api/posts.api';
import { publishedLabel } from '../lib/format';

type Props = { post: PostResponse; onClose: () => void; onSeen: () => void };

/** Interesados en un aviso propio: su perfil, su mensaje y WhatsApp. */
export default function InterestsDialog({ post, onClose, onSeen }: Props) {
  const [rows, setRows] = useState<PostInterestRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seen = useRef(onSeen);

  useEffect(() => {
    let alive = true;
    postsApi
      .interests(post.id)
      .then(async (list) => {
        if (!alive) return;
        setRows(list);
        if (!list.some((r) => r.isNew)) return;
        await postsApi.markInterestsSeen(post.id);
        if (alive) seen.current();
      })
      .catch((err: unknown) => {
        if (alive) setError(err instanceof ApiError ? err.message : 'No se pudo cargar la lista. Inténtalo de nuevo.');
      });
    return () => {
      alive = false;
    };
  }, [post.id]);

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="interests-title">
      <DialogTitle id="interests-title">Interesados en “{post.title}”</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error">{error}</Alert>}
        {!rows && !error && (
          <Box sx={{ py: 6, display: 'grid', placeItems: 'center' }}>
            <CircularProgress aria-label="Cargando interesados" />
          </Box>
        )}
        {rows?.length === 0 && <Typography sx={{ color: 'text.secondary' }}>Todavía no hay interesados.</Typography>}
        {!!rows?.length && post.type === 'HIRING' && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Escribe a quien te convenza. Cuando marques el aviso como cubierto, a quienes no les escribiste les avisamos que ya se cubrió.
          </Alert>
        )}
        <Stack divider={<Divider />} spacing={2}>
          {rows?.map((row) => (
            <InterestItem key={row.user.id} row={row} postId={post.id} title={post.title} />
          ))}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={onClose}>
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function InterestItem({ row, postId, title }: { row: PostInterestRow; postId: number; title: string }) {
  const { user } = row;
  const [contacted, setContacted] = useState(row.contacted);
  // Se marca al tocar "Escribir" (abre WhatsApp en otra pestaña); si falla no se bloquea el contacto.
  const markContacted = () => {
    if (contacted) return;
    setContacted(true);
    postsApi.markInterestContacted(postId, user.id).catch(() => setContacted(false));
  };
  const text = `Hola ${user.firstName}, vi que te interesa mi aviso “${title}” en ${APP_NAME}.`;
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
      <Stack direction="row" spacing={1.5} sx={{ flexGrow: 1, minWidth: 0 }}>
        <Avatar src={mediaSrc(user.avatar?.url)} alt="" sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 700 }}>
          {initials(user)}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <TextLink href={routes.publicProfile(user.id)} target="_blank" sx={{ fontWeight: 700, color: 'text.primary' }}>
              {user.firstName} {user.lastName}
            </TextLink>
            {row.isNew && <Chip size="small" color="primary" label="Nuevo" />}
            {contacted && <Chip size="small" color="success" variant="outlined" label="Ya le escribiste" />}
          </Stack>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {[user.headline, publishedLabel(row.createdAt)].filter(Boolean).join(' · ')}
          </Typography>
          {row.message && <Typography sx={{ mt: 0.5, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{row.message}</Typography>}
        </Box>
      </Stack>
      <Button
        component="a"
        href={`https://wa.me/${row.phone.replace('+', '')}?text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={markContacted}
        variant={contacted ? 'outlined' : 'contained'}
        color="success"
        startIcon={<WhatsAppIcon />}
        sx={{ flexShrink: 0 }}
      >
        Escribir
      </Button>
    </Stack>
  );
}
