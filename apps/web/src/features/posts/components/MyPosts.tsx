'use client';

import { useLayoutEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip, { type ChipProps } from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import CampaignIcon from '@mui/icons-material/Campaign';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import GroupsIcon from '@mui/icons-material/Groups';
import EditIcon from '@mui/icons-material/Edit';
import PauseCircleIcon from '@mui/icons-material/PauseCircle';
import PlayCircleIcon from '@mui/icons-material/PlayCircle';
import ReplayIcon from '@mui/icons-material/Replay';
import { MAX_OPEN_POSTS, payLabel, type PostResponse } from '@jobs/contracts';
import Link from '@/components/ui/Link';
import TextLink from '@/components/ui/TextLink';
import { DEFAULT_TRADE_ICON, TRADE_ICONS } from '@/components/ui/trade-icons';
import { routes } from '@/config/routes';
import { ApiError } from '@/lib/http';
import { mediaSrc } from '@/lib/media';
import { postsApi } from '../api/posts.api';
import { contactsLabel, expiryLabel, placeLabel, publishedLabel } from '../lib/format';
import { notifyNotificationsChanged } from '@/features/notifications';
import InterestsDialog from './InterestsDialog';
import PostTypeChip from './PostTypeChip';

const DAY_MS = 24 * 60 * 60 * 1000;

function statusChip(post: PostResponse): { label: string; color: ChipProps['color'] } {
  if (post.status === 'HIDDEN') return { label: 'Dado de baja', color: 'error' };
  if (post.status === 'CLOSED') return { label: 'Cubierto', color: 'default' };
  if (post.status === 'PAUSED') return { label: 'Pausado', color: 'warning' };
  if (post.isExpired) return { label: 'Vencido', color: 'warning' };
  return { label: `Activo · ${expiryLabel(post.expiresAt).toLowerCase()}`, color: 'success' };
}

/** Pronto a vencer (5 días o menos): conviene ofrecer "Renovar". */
const expiresSoon = (post: PostResponse) => new Date(post.expiresAt).getTime() - Date.now() < 5 * DAY_MS;

type Action = 'pause' | 'activate' | 'close' | 'renew';

const MESSAGES: Record<Action, string> = {
  pause: 'Aviso pausado: ya no aparece en el listado',
  activate: 'Aviso activo otra vez',
  close: '¡Bien! Aviso marcado como cubierto',
  renew: 'Aviso renovado por 30 días',
};

/** "Mis avisos": estado de cada uno y acciones de un toque (pausar, cubierto, renovar, editar, borrar). */
/** `openInterests`: id de un aviso cuya lista de interesados se abre al entrar (desde una notificación). */
export default function MyPosts({ initial, openInterests }: { initial: PostResponse[]; openInterests?: number }) {
  const [posts, setPosts] = useState(initial);
  const [busy, setBusy] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<PostResponse | null>(null);
  const [showing, setShowing] = useState<PostResponse | null>(() => initial.find((p) => p.id === openInterests) ?? null);
  const open = posts.filter((p) => p.status === 'ACTIVE' || p.status === 'PAUSED').length;

  // Next conserva la página oculta al navegar: al volver no debe quedar la lista abierta.
  useLayoutEffect(() => () => setShowing(null), []);

  const run = async (post: PostResponse, action: Action) => {
    setBusy(post.id);
    setError(null);
    try {
      const updated =
        action === 'renew'
          ? await postsApi.renew(post.id)
          : await postsApi.setStatus(post.id, action === 'pause' ? 'PAUSED' : action === 'close' ? 'CLOSED' : 'ACTIVE');
      setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setToast(
        action === 'close' && post.type === 'HIRING' && post.stats?.interests
          ? 'Aviso cubierto. A los interesados que no contactaste les avisamos.'
          : MESSAGES[action],
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo actualizar el aviso. Inténtalo de nuevo.');
    } finally {
      setBusy(null);
    }
  };

  const remove = async (post: PostResponse) => {
    setBusy(post.id);
    setError(null);
    try {
      await postsApi.remove(post.id);
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      setToDelete(null);
      setToast('Aviso borrado');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo borrar el aviso.');
      setToDelete(null);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Box>
          <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '2rem', md: '2.5rem' } }}>
            Mis avisos
          </Typography>
          <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>
            {posts.length === 0
              ? 'Aquí verás los avisos que publiques.'
              : `${open} de ${MAX_OPEN_POSTS} abiertos. Cuando consigas lo que buscabas, márcalo como cubierto.`}
          </Typography>
        </Box>
        <Button
          component={Link}
          href={routes.newPost}
          variant="contained"
          size="large"
          startIcon={<AddIcon />}
          disabled={open >= MAX_OPEN_POSTS}
        >
          Publicar aviso
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mt: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {posts.length === 0 ? (
        <Box sx={{ mt: 3, py: 8, px: 2, textAlign: 'center', border: 1, borderStyle: 'dashed', borderColor: 'divider', borderRadius: 2 }}>
          <CampaignIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
          <Typography variant="h6" component="p" sx={{ mt: 1 }}>
            Todavía no publicaste avisos
          </Typography>
          <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>
            Busca personal para tu obra o avisa que estás disponible. Es gratis.
          </Typography>
        </Box>
      ) : (
        <Stack spacing={2} sx={{ mt: 3 }}>
          {posts.map((post) => {
            const chip = statusChip(post);
            const isBusy = busy === post.id;
            const editable = post.status !== 'HIDDEN';
            const live = post.status === 'ACTIVE' && !post.isExpired;
            return (
              <Card key={post.id} sx={{ p: 2, opacity: isBusy ? 0.6 : 1, transition: 'opacity .2s' }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Box
                    sx={{
                      width: { xs: '100%', sm: 150 },
                      aspectRatio: '4 / 3',
                      flexShrink: 0,
                      borderRadius: 1.5,
                      overflow: 'hidden',
                      bgcolor: 'action.hover',
                      display: 'grid',
                      placeItems: 'center',
                      color: 'text.disabled',
                      '& svg': { fontSize: 44 },
                    }}
                  >
                    {post.cover ? (
                      <Box
                        component="img"
                        src={mediaSrc(post.cover.url)}
                        alt=""
                        sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    ) : (
                      ((post.trades[0] && TRADE_ICONS[post.trades[0].slug]) ?? DEFAULT_TRADE_ICON)
                    )}
                  </Box>

                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                      <PostTypeChip type={post.type} />
                      <Chip size="small" label={chip.label} color={chip.color} variant={chip.color === 'default' ? 'outlined' : 'filled'} />
                    </Stack>
                    <TextLink
                      href={routes.post(post.id)}
                      sx={{ display: 'block', mt: 1, fontWeight: 700, fontSize: '1.1rem', color: 'text.primary' }}
                    >
                      {post.title}
                    </TextLink>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.25 }}>
                      {[payLabel(post), placeLabel(post), `Publicado: ${publishedLabel(post.createdAt).toLowerCase()}`].join(' · ')}
                    </Typography>
                    {post.stats && (
                      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.25 }}>
                        {contactsLabel(post.stats)}
                      </Typography>
                    )}
                    {post.status === 'HIDDEN' && (
                      <Typography variant="body2" sx={{ color: 'error.main', mt: 0.5 }}>
                        Un administrador lo dio de baja por no cumplir las reglas. Ya no se puede editar.
                      </Typography>
                    )}

                    <Stack direction="row" useFlexGap spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                      {post.stats && post.stats.interests > 0 && (
                        <Button size="small" variant="outlined" startIcon={<GroupsIcon />} onClick={() => setShowing(post)}>
                          Ver interesados
                          {post.stats.newInterests > 0 && (
                            <Chip
                              size="small"
                              color="primary"
                              label={post.stats.newInterests === 1 ? '1 nuevo' : `${post.stats.newInterests} nuevos`}
                              sx={{ ml: 1, height: 20 }}
                            />
                          )}
                        </Button>
                      )}
                      {(post.isExpired || post.status === 'CLOSED' || (live && expiresSoon(post))) && editable && (
                        <Button
                          size="small"
                          variant="contained"
                          startIcon={<ReplayIcon />}
                          disabled={isBusy}
                          onClick={() => void run(post, 'renew')}
                        >
                          {post.status === 'CLOSED' ? 'Volver a publicar' : 'Renovar 30 días'}
                        </Button>
                      )}
                      {post.status === 'PAUSED' && !post.isExpired && (
                        <Button
                          size="small"
                          variant="contained"
                          startIcon={<PlayCircleIcon />}
                          disabled={isBusy}
                          onClick={() => void run(post, 'activate')}
                        >
                          Reactivar
                        </Button>
                      )}
                      {editable && post.status !== 'CLOSED' && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="secondary"
                          component={Link}
                          href={routes.editPost(post.id)}
                          startIcon={<EditIcon />}
                        >
                          Editar
                        </Button>
                      )}
                      {live && (
                        <Button
                          size="small"
                          color="inherit"
                          startIcon={<PauseCircleIcon />}
                          disabled={isBusy}
                          onClick={() => void run(post, 'pause')}
                        >
                          Pausar
                        </Button>
                      )}
                      {(post.status === 'ACTIVE' || post.status === 'PAUSED') && (
                        <Button
                          size="small"
                          color="success"
                          startIcon={<CheckCircleIcon />}
                          disabled={isBusy}
                          onClick={() => void run(post, 'close')}
                        >
                          {post.type === 'HIRING' ? 'Ya conseguí personal' : 'Ya conseguí trabajo'}
                        </Button>
                      )}
                      <Tooltip title="Borrar">
                        <IconButton
                          size="small"
                          aria-label={`Borrar ${post.title}`}
                          disabled={isBusy}
                          onClick={() => setToDelete(post)}
                          sx={{ ml: 'auto' }}
                        >
                          <DeleteOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Box>
                </Stack>
              </Card>
            );
          })}
        </Stack>
      )}

      {showing && (
        <InterestsDialog
          post={showing}
          onClose={() => setShowing(null)}
          onSeen={() => {
            setPosts((prev) => prev.map((p) => (p.id === showing.id && p.stats ? { ...p, stats: { ...p.stats, newInterests: 0 } } : p)));
            notifyNotificationsChanged();
          }}
        />
      )}

      <Dialog open={!!toDelete} onClose={busy ? undefined : () => setToDelete(null)} maxWidth="xs" fullWidth>
        <DialogTitle>¿Borrar este aviso?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            “{toDelete?.title}” se borra para siempre. Si solo ya conseguiste lo que buscabas, mejor márcalo como cubierto.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={() => setToDelete(null)} disabled={!!busy} autoFocus>
            Cancelar
          </Button>
          <Button variant="contained" color="error" disabled={!!busy} onClick={() => toDelete && void remove(toDelete)}>
            {busy ? 'Borrando…' : 'Borrar'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={!!toast}
        autoHideDuration={2500}
        onClose={() => setToast(null)}
        message={toast}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </>
  );
}
