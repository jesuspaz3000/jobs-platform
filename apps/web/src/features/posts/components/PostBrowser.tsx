'use client';

import { useState } from 'react';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import TouchAppIcon from '@mui/icons-material/TouchApp';
import type { PostResponse, PostSummary } from '@jobs/contracts';
import { ApiError } from '@/lib/http';
import { postsApi } from '../api/posts.api';
import { type PostFiltersValue, postsHref } from '../lib/query';
import PostPagination from './PostPagination';
import PostPanel from './PostPanel';
import PostRow from './PostRow';

type Props = {
  posts: PostSummary[];
  filters: PostFiltersValue;
  page: number;
  totalPages: number;
  /** Aviso abierto al cargar (el de ?post= o el primero), ya leído en el servidor. */
  initial: PostResponse | null;
};

/** Altura disponible bajo la barra superior: lista y panel se desplazan por separado. */
const PANEL_HEIGHT = 'calc(100vh - 104px)';

/**
 * Listado tipo bolsa de trabajo: a la izquierda los avisos resumidos y a la derecha el elegido
 * completo. En el celular solo la lista: tocar un aviso abre su página.
 */
export default function PostBrowser({ posts, filters, page, totalPages, initial }: Props) {
  const theme = useTheme();
  const [selectedId, setSelectedId] = useState(initial?.id ?? posts[0]?.id ?? null);
  const [details, setDetails] = useState<Record<number, PostResponse>>(() => (initial ? { [initial.id]: initial } : {}));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selected = selectedId ? details[selectedId] : undefined;

  const select = async (event: React.MouseEvent<HTMLAnchorElement>, id: number) => {
    // En pantallas chicas no hay panel (y Ctrl+clic abre otra pestaña): el link sigue a la página del aviso.
    const wide = window.matchMedia(theme.breakpoints.up('md').replace('@media ', '')).matches;
    if (!wide || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    setSelectedId(id);
    setError(null);
    // La URL apunta al aviso abierto (se puede compartir o recargar) sin volver a pedir la página.
    window.history.replaceState(null, '', postsHref(filters, page, id));
    if (details[id]) return;
    setLoading(true);
    try {
      const post = await postsApi.get(id);
      setDetails((prev) => ({ ...prev, [id]: post }));
    } catch (err) {
      setError(err instanceof ApiError && err.status === 404 ? 'Este aviso ya no está disponible.' : 'No se pudo cargar el aviso. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'minmax(320px, 5fr) 7fr' }, alignItems: 'start' }}>
      <Box>
        <Paper variant="outlined" sx={{ overflow: 'hidden', borderRadius: 2 }}>
          {posts.map((post, index) => (
            <Box key={post.id}>
              {index > 0 && <Divider />}
              <PostRow post={post} selected={post.id === selectedId} onSelect={(event) => void select(event, post.id)} />
            </Box>
          ))}
        </Paper>
        <PostPagination filters={filters} page={page} totalPages={totalPages} />
      </Box>

      {/* key: al cambiar de aviso, el panel vuelve arriba. */}
      <Paper
        key={selectedId ?? 'none'}
        variant="outlined"
        sx={{
          display: { xs: 'none', md: 'block' },
          position: 'sticky',
          top: 88,
          maxHeight: PANEL_HEIGHT,
          overflowY: 'auto',
          borderRadius: 2,
        }}
      >
        {loading && <LinearProgress sx={{ position: 'sticky', top: 0, zIndex: 1 }} aria-label="Cargando aviso" />}
        {error ? (
          <Typography sx={{ p: 4, color: 'text.secondary' }}>{error}</Typography>
        ) : selected ? (
          <PostPanel post={selected} />
        ) : loading ? (
          <Box sx={{ minHeight: 320 }} />
        ) : (
          <Box sx={{ p: 6, textAlign: 'center', color: 'text.secondary' }}>
            <TouchAppIcon sx={{ fontSize: 44, color: 'text.disabled' }} />
            <Typography sx={{ mt: 1 }}>Elige un aviso para ver todos sus detalles.</Typography>
          </Box>
        )}
      </Paper>
    </Box>
  );
}
