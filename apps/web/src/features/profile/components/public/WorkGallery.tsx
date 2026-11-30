'use client';

import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddAPhotoIcon from '@mui/icons-material/AddAPhoto';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditIcon from '@mui/icons-material/Edit';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';
import { type PortfolioItemResponse, TRADES } from '@jobs/contracts';
import Lightbox from '@/components/ui/Lightbox';
import { mediaSrc } from '@/lib/media';

const meta = (work: PortfolioItemResponse) =>
  [TRADES.find((t) => t.slug === work.tradeSlug)?.name, work.districtName, work.year].filter(Boolean).join(' · ');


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

      <Lightbox
        index={open?.index ?? null}
        images={open?.work.images ?? []}
        title={open?.work.title ?? ''}
        subtitle={open ? meta(open.work) : null}
        caption={open?.work.description}
        onIndexChange={(index) => setOpen((prev) => prev && { ...prev, index })}
        onClose={() => setOpen(null)}
      />
    </>
  );
}
