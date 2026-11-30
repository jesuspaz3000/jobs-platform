'use client';

import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CloseIcon from '@mui/icons-material/Close';
import type { MediaResponse } from '@jobs/contracts';
import { mediaSrc } from '@/lib/media';

const navSx = {
  position: 'absolute',
  top: '50%',
  transform: 'translateY(-50%)',
  bgcolor: 'rgba(0,0,0,0.55)',
  color: 'common.white',
  '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' },
} as const;

type Props = {
  /** null = cerrado. */
  index: number | null;
  images: MediaResponse[];
  title: string;
  /** Línea debajo del título (oficio, distrito, año...). */
  subtitle?: string | null;
  /** Texto debajo de la foto. */
  caption?: string | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
};

/** Fotos a pantalla completa, con flechas (y las teclas ← →) para pasar de una a otra. */
export default function Lightbox({ index, images, title, subtitle, caption, onIndexChange, onClose }: Props) {
  const open = index !== null && images.length > 0;
  const current = index ?? 0;
  const move = (delta: number) => onIndexChange((current + delta + images.length) % images.length);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen
      slotProps={{ paper: { sx: { bgcolor: 'rgba(8,10,12,0.96)', color: 'common.white' } } }}
      aria-label={title}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') move(1);
        if (e.key === 'ArrowLeft') move(-1);
      }}
    >
      {open && (
        <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ p: 2, display: 'flex', alignItems: 'flex-start', gap: 2 }}>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography variant="h6" component="h2">
                {title}
              </Typography>
              <Typography variant="body2" sx={{ color: 'grey.400' }}>
                {[subtitle, `Foto ${current + 1} de ${images.length}`].filter(Boolean).join(' · ')}
              </Typography>
            </Box>
            <IconButton aria-label="Cerrar" onClick={onClose} sx={{ color: 'common.white' }}>
              <CloseIcon />
            </IconButton>
          </Box>
          <Box sx={{ position: 'relative', flexGrow: 1, minHeight: 0, display: 'grid', placeItems: 'center', px: { xs: 0, sm: 8 } }}>
            <Box
              component="img"
              src={mediaSrc(images[current]?.url)}
              alt={`${title}, foto ${current + 1}`}
              sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', display: 'block' }}
            />
            {images.length > 1 && (
              <>
                <IconButton aria-label="Foto anterior" onClick={() => move(-1)} sx={{ ...navSx, left: 8 }}>
                  <ChevronLeftIcon fontSize="large" />
                </IconButton>
                <IconButton aria-label="Foto siguiente" onClick={() => move(1)} sx={{ ...navSx, right: 8 }}>
                  <ChevronRightIcon fontSize="large" />
                </IconButton>
              </>
            )}
          </Box>
          {caption && <Typography sx={{ p: 2, color: 'grey.300', maxWidth: 800, mx: 'auto', textAlign: 'center' }}>{caption}</Typography>}
        </Box>
      )}
    </Dialog>
  );
}
