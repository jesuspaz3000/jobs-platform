'use client';

import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddAPhotoIcon from '@mui/icons-material/AddAPhoto';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditIcon from '@mui/icons-material/Edit';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';
import { MAX_PORTFOLIO_ITEMS, type MyProfileResponse, type PortfolioItemResponse, TRADES } from '@jobs/contracts';
import { mediaSrc } from '@/lib/media';
import DeleteWorkDialog from '../DeleteWorkDialog';
import StepActions from '../StepActions';
import WorkDialog from '../WorkDialog';

type Props = {
  profile: MyProfileResponse;
  onSaved: (p: MyProfileResponse) => void;
  onUpdated: (p: MyProfileResponse) => void;
  onBack: () => void;
};

/** Paso 4: "Mis trabajos". Cada trabajo se guarda al instante desde su diálogo. */
export default function PortfolioStep({ profile, onSaved, onUpdated, onBack }: Props) {
  const [editing, setEditing] = useState<{ open: boolean; work: PortfolioItemResponse | null }>({ open: false, work: null });
  const [toDelete, setToDelete] = useState<PortfolioItemResponse | null>(null);
  const canAdd = profile.portfolio.length < MAX_PORTFOLIO_ITEMS;
  const openNew = () => setEditing({ open: true, work: null });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSaved(profile);
  };

  return (
    <>
      <form onSubmit={handleSubmit} noValidate>
        <Typography variant="h5" component="h2">
          Mis trabajos
        </Typography>
        <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>
          Sube fotos de obras que hiciste. Valen más que cualquier papel: el cliente ve tu trabajo.
        </Typography>

        <Box sx={{ mt: 3, display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' } }}>
          {profile.portfolio.map((work) => (
            <Card key={work.id} sx={{ display: 'flex', flexDirection: 'column' }}>
              <Box sx={{ position: 'relative', aspectRatio: '4 / 3', bgcolor: 'action.hover' }}>
                {work.images[0] && (
                  <Box
                    component="img"
                    src={mediaSrc(work.images[0].url)}
                    alt={work.title}
                    loading="lazy"
                    sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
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
              <CardContent sx={{ flexGrow: 1, pb: 1 }}>
                <Typography sx={{ fontWeight: 700, lineHeight: 1.25 }}>{work.title}</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                  {[TRADES.find((t) => t.slug === work.tradeSlug)?.name, work.districtName, work.year].filter(Boolean).join(' · ')}
                </Typography>
              </CardContent>
              <Box sx={{ px: 1, pb: 1, display: 'flex', justifyContent: 'flex-end' }}>
                <Tooltip title="Editar">
                  <IconButton aria-label={`Editar ${work.title}`} onClick={() => setEditing({ open: true, work })}>
                    <EditIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Borrar">
                  <IconButton aria-label={`Borrar ${work.title}`} onClick={() => setToDelete(work)}>
                    <DeleteOutlinedIcon />
                  </IconButton>
                </Tooltip>
              </Box>
            </Card>
          ))}

          {canAdd && (
            <ButtonBase
              onClick={openNew}
              sx={{
                minHeight: 220,
                borderRadius: 2,
                border: 2,
                borderStyle: 'dashed',
                borderColor: 'divider',
                flexDirection: 'column',
                gap: 1,
                p: 3,
                color: 'text.secondary',
                '&:hover': { borderColor: 'primary.main', color: 'text.primary' },
              }}
            >
              <AddAPhotoIcon sx={{ fontSize: 40, color: 'primary.main' }} />
              <Typography sx={{ fontWeight: 700, color: 'text.primary' }}>Agregar un trabajo</Typography>
              <Typography variant="body2">Fotos + qué hiciste</Typography>
            </ButtonBase>
          )}
        </Box>

        {profile.portfolio.length === 0 && (
          <Alert severity="info" sx={{ mt: 2 }}>
            ¿No tienes fotos de obras anteriores? Puedes saltar este paso y agregarlas cuando termines tu próximo trabajo.
          </Alert>
        )}

        <StepActions saving={false} error={null} onBack={onBack} label="Terminar" />
      </form>

      {/* Fuera del <form>: en React el submit de un diálogo (portal) subiría hasta el form del paso. */}

      <WorkDialog
        open={editing.open}
        work={editing.work}
        profile={profile}
        onClose={() => setEditing({ open: false, work: null })}
        onSaved={onUpdated}
      />

      <DeleteWorkDialog work={toDelete} onClose={() => setToDelete(null)} onDeleted={onUpdated} />
    </>
  );
}
