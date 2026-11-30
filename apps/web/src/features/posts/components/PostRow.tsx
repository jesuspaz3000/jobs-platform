'use client';

import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';
import PlaceIcon from '@mui/icons-material/Place';
import { payLabel, type PostSummary } from '@jobs/contracts';
import Link from '@/components/ui/Link';
import { DEFAULT_TRADE_ICON, TRADE_ICONS } from '@/components/ui/trade-icons';
import { routes } from '@/config/routes';
import { mediaSrc } from '@/lib/media';
import { placeLabel, publishedLabel } from '../lib/format';
import PostTypeChip from './PostTypeChip';

type Props = {
  post: PostSummary;
  selected: boolean;
  /** En la computadora abre el aviso en el panel derecho; en el celular el link va a la página del aviso. */
  onSelect: (event: React.MouseEvent<HTMLAnchorElement>) => void;
};

/** Fila del listado: foto chica, qué se busca, pago, oficios, lugar y cuándo se publicó. */
export default function PostRow({ post, selected, onSelect }: Props) {
  const mainTrade = post.trades[0]?.slug;
  return (
    <ButtonBase
      component={Link}
      href={routes.post(post.id)}
      onClick={onSelect}
      aria-current={selected ? 'true' : undefined}
      sx={{
        width: '100%',
        p: 1.5,
        gap: 1.5,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'flex-start',
        textAlign: 'left',
        // Cada aviso es una tarjeta; la elegida lleva el borde amarillo (el anillo no cambia su tamaño).
        border: 1,
        borderRadius: 2,
        borderColor: selected ? 'primary.main' : 'divider',
        boxShadow: (theme) => (selected ? `0 0 0 1px ${theme.vars?.palette.primary.main}` : 'none'),
        bgcolor: selected ? 'action.selected' : 'background.paper',
        transition: 'background-color .15s, border-color .15s',
        '&:hover': { bgcolor: selected ? 'action.selected' : 'action.hover', borderColor: selected ? 'primary.main' : 'text.disabled' },
        '&.Mui-focusVisible': { outline: 2, outlineColor: 'primary.main', outlineOffset: 2 },
      }}
    >
      <Box
        sx={{
          position: 'relative',
          width: { xs: 76, sm: 92 },
          height: { xs: 76, sm: 92 },
          flexShrink: 0,
          borderRadius: 1.5,
          overflow: 'hidden',
          bgcolor: 'action.hover',
          display: 'grid',
          placeItems: 'center',
          color: 'text.disabled',
          '& > svg': { fontSize: 40 },
        }}
      >
        {post.cover ? (
          <Box component="img" src={mediaSrc(post.cover.url)} alt="" loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        ) : (
          ((mainTrade && TRADE_ICONS[mainTrade]) ?? DEFAULT_TRADE_ICON)
        )}
        {post.imagesCount > 1 && (
          <Box
            sx={{
              position: 'absolute',
              right: 4,
              bottom: 4,
              px: 0.5,
              borderRadius: 0.75,
              display: 'flex',
              alignItems: 'center',
              gap: 0.25,
              bgcolor: 'rgba(0,0,0,0.65)',
              color: 'common.white',
              fontSize: '0.7rem',
              fontWeight: 600,
            }}
          >
            <PhotoLibraryIcon sx={{ fontSize: 12 }} /> {post.imagesCount}
          </Box>
        )}
      </Box>

      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <PostTypeChip type={post.type} sx={{ height: 22, fontSize: '0.72rem', '& .MuiChip-icon': { fontSize: 15 } }} />
          <Typography variant="caption" sx={{ color: 'text.secondary', flexShrink: 0 }}>
            {publishedLabel(post.createdAt)}
          </Typography>
        </Stack>
        <Typography
          component="h3"
          sx={{
            mt: 0.75,
            fontWeight: 700,
            lineHeight: 1.25,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {post.title}
        </Typography>
        <Typography variant="body2" sx={{ mt: 0.25, fontWeight: 800, color: 'warning.main' }}>
          {payLabel(post)}
        </Typography>
        <Typography variant="body2" sx={{ mt: 0.25, color: 'text.secondary', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {post.trades.map((t) => t.name).join(' · ')}
        </Typography>
        <Stack direction="row" spacing={0.5} sx={{ mt: 0.25, alignItems: 'center', color: 'text.secondary' }}>
          <PlaceIcon sx={{ fontSize: 16 }} />
          <Typography variant="body2" sx={{ color: 'inherit' }}>
            {placeLabel(post)}
          </Typography>
        </Stack>
      </Box>
    </ButtonBase>
  );
}
