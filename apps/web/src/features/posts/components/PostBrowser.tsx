'use client';

import { useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import TouchAppIcon from '@mui/icons-material/TouchApp';
import type { PostResponse, PostSummary } from '@jobs/contracts';
import { ApiError } from '@/lib/http';
import { postsApi } from '../api/posts.api';
import { type PostFiltersValue, postsHref } from '../lib/query';
import PostPagination from './PostPagination';
import PostPanel from './PostPanel';
import PostPanelSkeleton from './PostPanelSkeleton';
import PostRow from './PostRow';

type Props = {
  posts: PostSummary[];
  filters: PostFiltersValue;
  page: number;
  totalPages: number;
  /** Aviso abierto al cargar (el de ?post= o el primero), ya leído en el servidor. */
  initial: PostResponse | null;
};

/** Copia sin la clave id. */
const without = <T,>(record: Record<number, T>, id: number) => {
  const copy = { ...record };
  delete copy[id];
  return copy;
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
  const [errors, setErrors] = useState<Record<number, string>>({});
  // Pedidos en curso: pasar el mouse y luego hacer click no pide el mismo aviso dos veces.
  const pending = useRef(new Map<number, Promise<void>>());
  const selected = selectedId ? details[selectedId] : undefined;
  const error = selectedId ? errors[selectedId] : undefined;

  /** Trae el aviso completo (una sola vez) y lo guarda para mostrarlo al instante. */
  const load = (id: number) => {
    if (details[id] || pending.current.has(id)) return;
    const request = postsApi
      .get(id)
      .then((post) => {
        setDetails((prev) => ({ ...prev, [id]: post }));
        setErrors((prev) => without(prev, id));
      })
      .catch((err: unknown) => {
        const message = err instanceof ApiError && err.status === 404 ? 'Este aviso ya no está disponible.' : 'No se pudo cargar el aviso. Inténtalo de nuevo.';
        setErrors((prev) => ({ ...prev, [id]: message }));
      })
      .finally(() => pending.current.delete(id));
    pending.current.set(id, request);
  };

  const select = (event: React.MouseEvent<HTMLAnchorElement>, id: number) => {
    // En pantallas chicas no hay panel (y Ctrl+clic abre otra pestaña): el link sigue a la página del aviso.
    const wide = window.matchMedia(theme.breakpoints.up('md').replace('@media ', '')).matches;
    if (!wide || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    setSelectedId(id);
    // Reintentar si la vez anterior falló.
    if (errors[id]) setErrors((prev) => without(prev, id));
    // La URL apunta al aviso abierto (se puede compartir o recargar). Se pasa el estado actual del
    // historial para que el router de Next no lo tome como navegación: si no, vuelve a pedir y
    // pintar toda la página (lista, filtros y pie) en vez de cambiar solo el panel.
    window.history.replaceState(window.history.state, '', postsHref(filters, page, id));
    load(id);
  };

  return (
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'minmax(320px, 5fr) 7fr' }, alignItems: 'start' }}>
      <Box>
        <Stack spacing={1.5}>
          {posts.map((post) => (
            // Al pasar el mouse ya se pide el aviso: al hacer click suele estar listo.
            <Box key={post.id} onPointerEnter={(e) => e.pointerType === 'mouse' && load(post.id)}>
              <PostRow post={post} selected={post.id === selectedId} onSelect={(event) => select(event, post.id)} />
            </Box>
          ))}
        </Stack>
        <PostPagination filters={filters} page={page} totalPages={totalPages} />
      </Box>

      {/* key: al elegir otro aviso, el panel vuelve arriba. Alto fijo: cambiar de aviso no mueve el resto de la página. */}
      <Paper
        key={selectedId ?? 'none'}
        variant="outlined"
        sx={{
          display: { xs: 'none', md: 'block' },
          position: 'sticky',
          top: 88,
          height: PANEL_HEIGHT,
          overflowY: 'auto',
          borderRadius: 2,
        }}
      >
        {error ? (
          <Typography sx={{ p: 4, color: 'text.secondary' }}>{error}</Typography>
        ) : selected ? (
          <PostPanel
            post={selected}
            // Guardado en la copia: al volver a elegir este aviso sigue como lo dejó.
            onInterestChange={(myInterest) => setDetails((prev) => ({ ...prev, [selected.id]: { ...selected, myInterest } }))}
          />
        ) : selectedId ? (
          <PostPanelSkeleton />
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
