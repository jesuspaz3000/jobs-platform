'use client';

import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddAPhotoIcon from '@mui/icons-material/AddAPhoto';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditIcon from '@mui/icons-material/Edit';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';
import { type PortfolioItemResponse, TRADES } from '@jobs/contracts';
import { mediaSrc } from '@/lib/media';

const meta = (work: PortfolioItemResponse) =>
  [TRADES.find((t) => t.slug === work.tradeSlug)?.name, work.districtName, work.year].filter(Boolean).join(' · ');

const navSx = {
  position: 'absolute',
  top: '50%',
  transform: 'translateY(-50%)',
  bgcolor: 'rgba(0,0,0,0.55)',
  color: 'common.white',
  '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' },
} as const;

type OwnerActions = {
  onEdit: (work: PortfolioItemResponse) => void;
  onDelete: (work: PortfolioItemResponse) => void;
  /** Sin esto no se muestra "Agregar" (llegó al máximo de trabajos). */
  onAdd?: () => void;
};

/**
 * Trabajos con fotos: tarjetas con portada y, al tocar, las fotos a pantalla completa.
 * Con `owner`, el dueño además edita, borra y agrega trabajos ahí mismo.
 */
export default function WorkGallery({ works, owner }: { works: PortfolioItemResponse[]; owner?: OwnerActions }) {
  const [open, setOpen] = useState<{ work: PortfolioItemResponse; index: number } | null>(null);

  const move = (delta: number) =>
    setOpen((prev) => prev && { ...prev, index: (prev.index + delta + prev.work.images.length) % prev.work.images.length });

  return (
    <>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' } }}>
        {works.map((work) => (
          <Box
            key={work.id}
            sx={{
              borderRadius: 2,
              overflow: 'hidden',
              border: 1,
              borderColor: 'divider',
              bgcolor: 'background.paper',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <ButtonBase
              onClick={() => setOpen({ work, index: 0 })}
              aria-label={`Ver fotos: ${work.title}`}
              sx={{
                display: 'block',
                flexGrow: 1,
                textAlign: 'left',
                '&:hover img': { transform: 'scale(1.04)' },
                '&.Mui-focusVisible': { outline: 2, outlineColor: 'primary.main', outlineOffset: -2 },
              }}
            >
              <Box sx={{ position: 'relative', aspectRatio: '4 / 3', overflow: 'hidden', bgcolor: 'action.hover' }}>
                {work.images[0] && (
                  <Box
                    component="img"
                    src={mediaSrc(work.images[0].url)}
                    alt=""
                    loading="lazy"
                    sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform .3s' }}
                  />
                )}
                {work.images.length > 1 && (
                  <Box
                    sx={{
                      position: 'absolute',
                      right: 8,
                      bottom: 8,
                      px: 1,
                      py: 0.25,
                      borderRadius: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.5,
                      bgcolor: 'rgba(0,0,0,0.65)',
                      color: 'common.white',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                    }}
                  >
                    <PhotoLibraryIcon sx={{ fontSize: 16 }} /> {work.images.length}
                  </Box>
                )}
              </Box>
              <Box sx={{ p: 2 }}>
                <Typography sx={{ fontWeight: 700, lineHeight: 1.25 }}>{work.title}</Typography>
                {meta(work) && (
                  <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                    {meta(work)}
                  </Typography>
                )}
              </Box>
            </ButtonBase>
            {owner && (
              <Box sx={{ px: 1, pb: 1, display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                <Button size="small" color="inherit" startIcon={<EditIcon />} onClick={() => owner.onEdit(work)}>
                  Editar
                </Button>
                <Tooltip title="Borrar">
                  <IconButton size="small" aria-label={`Borrar ${work.title}`} onClick={() => owner.onDelete(work)}>
                    <DeleteOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            )}
          </Box>
        ))}
        {owner?.onAdd && (
          <ButtonBase
            onClick={owner.onAdd}
            sx={{
              minHeight: 240,
              borderRadius: 2,
              border: 2,
              borderStyle: 'dashed',
              borderColor: 'divider',
              flexDirection: 'column',
              gap: 1,
              p: 3,
              color: 'text.secondary',
              '&:hover': { borderColor: 'primary.main', color: 'text.primary' },
              '&.Mui-focusVisible': { borderColor: 'primary.main' },
            }}
          >
            <AddAPhotoIcon sx={{ fontSize: 40, color: 'primary.main' }} />
            <Typography sx={{ fontWeight: 700, color: 'text.primary' }}>Agregar un trabajo</Typography>
            <Typography variant="body2">Fotos + qué hiciste</Typography>
          </ButtonBase>
        )}
      </Box>

      <Dialog
        open={!!open}
        onClose={() => setOpen(null)}
        fullScreen
        slotProps={{ paper: { sx: { bgcolor: 'rgba(8,10,12,0.96)', color: 'common.white' } } }}
        aria-label={open?.work.title}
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
                  {open.work.title}
                </Typography>
                <Typography variant="body2" sx={{ color: 'grey.400' }}>
                  {[meta(open.work), `Foto ${open.index + 1} de ${open.work.images.length}`].filter(Boolean).join(' · ')}
                </Typography>
              </Box>
              <IconButton aria-label="Cerrar" onClick={() => setOpen(null)} sx={{ color: 'common.white' }}>
                <CloseIcon />
              </IconButton>
            </Box>
            <Box sx={{ position: 'relative', flexGrow: 1, minHeight: 0, display: 'grid', placeItems: 'center', px: { xs: 0, sm: 8 } }}>
              <Box
                component="img"
                src={mediaSrc(open.work.images[open.index]?.url)}
                alt={`${open.work.title}, foto ${open.index + 1}`}
                sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', display: 'block' }}
              />
              {open.work.images.length > 1 && (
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
            {open.work.description && (
              <Typography sx={{ p: 2, color: 'grey.300', maxWidth: 800, mx: 'auto', textAlign: 'center' }}>{open.work.description}</Typography>
            )}
          </Box>
        )}
      </Dialog>
    </>
  );
}
