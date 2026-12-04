'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip, { type ChipProps } from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { type AdminPostListResponse, type AdminPostRow, POST_STATUSES, type PostStatus } from '@jobs/contracts';
import DataTable, { type Column } from '@/components/data-table/DataTable';
import TableFilterSelect from '@/components/data-table/TableFilterSelect';
import TableSearch from '@/components/data-table/TableSearch';
import TextLink from '@/components/ui/TextLink';
import { routes } from '@/config/routes';
import { ApiError } from '@/lib/http';
import { adminPostsApi } from '../../api/posts.api';
import { placeLabel, publishedLabel } from '../../lib/format';
import PostTypeChip from '../PostTypeChip';

const STATUS_COLOR: Record<PostStatus, ChipProps['color']> = { ACTIVE: 'success', PAUSED: 'warning', CLOSED: 'default', HIDDEN: 'error' };

/** Moderación: buscar avisos y dar de baja (o restaurar) los que no cumplen las reglas. */
export default function AdminPosts({ data }: { data: AdminPostListResponse }) {
  const router = useRouter();
  const [target, setTarget] = useState<{ post: AdminPostRow; status: 'ACTIVE' | 'HIDDEN' } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const columns: Column<AdminPostRow>[] = [
    {
      key: 'title',
      header: 'Aviso',
      maxWidth: 340,
      render: (post) => (
        <>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <PostTypeChip type={post.type} />
            <TextLink href={routes.post(post.id)} target="_blank" sx={{ fontWeight: 600, color: 'text.primary' }}>
              {post.title}
            </TextLink>
          </Stack>
        </>
      ),
    },
    {
      key: 'author',
      header: 'Autor',
      render: (post) => (
        <>
          <TextLink href={routes.publicProfile(post.author.id)} target="_blank" sx={{ color: 'text.primary' }}>
            {post.author.firstName} {post.author.lastName}
          </TextLink>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {post.authorPhone}
          </Typography>
        </>
      ),
    },
    {
      key: 'place',
      header: 'Lugar',
      render: (post) => placeLabel(post),
    },
    {
      key: 'status',
      header: 'Estado',
      render: (post) => (
        <>
          <Chip
            size="small"
            label={post.status === 'ACTIVE' && post.isExpired ? 'Vencido' : POST_STATUSES[post.status]}
            color={post.status === 'ACTIVE' && post.isExpired ? 'warning' : STATUS_COLOR[post.status]}
          />
        </>
      ),
    },
    {
      key: 'created',
      header: 'Publicado',
      nowrap: true,
      render: (post) => publishedLabel(post.createdAt),
    },
    {
      key: 'actions',
      header: 'Acción',
      align: 'right',
      nowrap: true,
      render: (post) => (
        <>
          {post.status === 'HIDDEN' ? (
            <Button size="small" onClick={() => setTarget({ post, status: 'ACTIVE' })}>
              Restaurar
            </Button>
          ) : (
            <Button size="small" color="error" onClick={() => setTarget({ post, status: 'HIDDEN' })}>
              Dar de baja
            </Button>
          )}
        </>
      ),
    },
  ];

  return (
    <>
      <Typography variant="h3" component="h1" sx={{ fontSize: '2.2rem' }}>
        Avisos
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>
        {data.total === 1 ? '1 aviso' : `${data.total} avisos`}. Da de baja los que no cumplan las reglas (estafas, datos falsos, contenido
        ofensivo).
      </Typography>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 3 }}>
        <TableSearch placeholder="Buscar por título, detalle, nombre o celular" />
        <TableFilterSelect param="status" label="Estado" options={POST_STATUSES} />
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mt: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <DataTable
        columns={columns}
        data={data}
        getRowId={(post) => post.id}
        emptyMessage="No hay avisos con esos filtros."
        aria-label="Avisos"
      />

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
          <Button
            variant="contained"
            color={target?.status === 'HIDDEN' ? 'error' : 'primary'}
            disabled={saving}
            onClick={() => void confirm()}
          >
            {saving ? 'Guardando…' : target?.status === 'HIDDEN' ? 'Dar de baja' : 'Restaurar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
