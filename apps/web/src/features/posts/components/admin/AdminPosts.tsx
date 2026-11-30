'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip, { type ChipProps } from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Pagination from '@mui/material/Pagination';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import SearchIcon from '@mui/icons-material/Search';
import { type AdminPostListResponse, type AdminPostRow, POST_STATUSES, type PostStatus } from '@jobs/contracts';
import TextLink from '@/components/ui/TextLink';
import { routes } from '@/config/routes';
import { ApiError } from '@/lib/http';
import { adminPostsApi } from '../../api/posts.api';
import { placeLabel, publishedLabel } from '../../lib/format';
import PostTypeChip from '../PostTypeChip';

export type AdminPostsFilters = { status?: PostStatus; q?: string; page: number };

const STATUS_COLOR: Record<PostStatus, ChipProps['color']> = { ACTIVE: 'success', PAUSED: 'warning', CLOSED: 'default', HIDDEN: 'error' };

function href(filters: AdminPostsFilters): string {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.q) params.set('q', filters.q);
  if (filters.page > 1) params.set('page', String(filters.page));
  const query = params.toString();
  return query ? `${routes.admin.posts}?${query}` : routes.admin.posts;
}

/** Moderación: buscar avisos y dar de baja (o restaurar) los que no cumplen las reglas. */
export default function AdminPosts({ data, filters }: { data: AdminPostListResponse; filters: AdminPostsFilters }) {
  const router = useRouter();
  const [q, setQ] = useState(filters.q ?? '');
  const [target, setTarget] = useState<{ post: AdminPostRow; status: 'ACTIVE' | 'HIDDEN' } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = (next: Partial<AdminPostsFilters>) => router.push(href({ ...filters, page: 1, ...next }));

  const confirm = async () => {
    if (!target) return;
    setSaving(true);
    setError(null);
    try {
      await adminPostsApi.setStatus(target.post.id, target.status);
      setTarget(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo actualizar el aviso.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Typography variant="h3" component="h1" sx={{ fontSize: '2.2rem' }}>
        Avisos
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>
        {data.total === 1 ? '1 aviso' : `${data.total} avisos`}. Da de baja los que no cumplan las reglas (estafas, datos falsos, contenido ofensivo).
      </Typography>

      <Stack
        component="form"
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ mt: 3 }}
        onSubmit={(e) => {
          e.preventDefault();
          go({ q: q.trim() || undefined });
        }}
      >
        <TextField
          size="small"
          label="Buscar"
          placeholder="Título, detalle, nombre o celular"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          sx={{ flexGrow: 1 }}
        />
        <TextField
          select
          size="small"
          label="Estado"
          value={filters.status ?? ''}
          onChange={(e) => go({ status: (e.target.value || undefined) as PostStatus | undefined })}
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="">Todos</MenuItem>
          {(Object.keys(POST_STATUSES) as PostStatus[]).map((s) => (
            <MenuItem key={s} value={s}>
              {POST_STATUSES[s]}
            </MenuItem>
          ))}
        </TextField>
        <Button type="submit" variant="contained" color="secondary" startIcon={<SearchIcon />}>
          Buscar
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mt: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <TableContainer component={Paper} variant="outlined" sx={{ mt: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Aviso</TableCell>
              <TableCell>Autor</TableCell>
              <TableCell>Lugar</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Publicado</TableCell>
              <TableCell align="right">Acción</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
                  No hay avisos con esos filtros.
                </TableCell>
              </TableRow>
            )}
            {data.items.map((post) => (
              <TableRow key={post.id} hover>
                <TableCell sx={{ maxWidth: 340 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <PostTypeChip type={post.type} />
                    <TextLink href={routes.post(post.id)} target="_blank" sx={{ fontWeight: 600, color: 'text.primary' }}>
                      {post.title}
                    </TextLink>
                  </Stack>
                </TableCell>
                <TableCell>
                  <TextLink href={routes.publicProfile(post.author.id)} target="_blank" sx={{ color: 'text.primary' }}>
                    {post.author.firstName} {post.author.lastName}
                  </TextLink>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {post.authorPhone}
                  </Typography>
                </TableCell>
                <TableCell>{placeLabel(post)}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={post.status === 'ACTIVE' && post.isExpired ? 'Vencido' : POST_STATUSES[post.status]}
                    color={post.status === 'ACTIVE' && post.isExpired ? 'warning' : STATUS_COLOR[post.status]}
                  />
                </TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{publishedLabel(post.createdAt)}</TableCell>
                <TableCell align="right">
                  {post.status === 'HIDDEN' ? (
                    <Button size="small" onClick={() => setTarget({ post, status: 'ACTIVE' })}>
                      Restaurar
                    </Button>
                  ) : (
                    <Button size="small" color="error" onClick={() => setTarget({ post, status: 'HIDDEN' })}>
                      Dar de baja
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {data.totalPages > 1 && (
        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'center' }}>
          <Pagination page={data.page} count={data.totalPages} shape="rounded" onChange={(_, page) => go({ page })} />
        </Box>
      )}

      <Dialog open={!!target} onClose={saving ? undefined : () => setTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{target?.status === 'HIDDEN' ? '¿Dar de baja este aviso?' : '¿Restaurar este aviso?'}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {target?.status === 'HIDDEN'
              ? `“${target.post.title}” dejará de verse y su autor ya no podrá editarlo ni renovarlo.`
              : `“${target?.post.title}” vuelve a estar activo (si no venció, se ve otra vez en el listado).`}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={() => setTarget(null)} disabled={saving} autoFocus>
            Cancelar
          </Button>
          <Button variant="contained" color={target?.status === 'HIDDEN' ? 'error' : 'primary'} disabled={saving} onClick={() => void confirm()}>
            {saving ? 'Guardando…' : target?.status === 'HIDDEN' ? 'Dar de baja' : 'Restaurar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
