'use client';

import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import type { Theme } from '@mui/material/styles';
import AddAPhotoIcon from '@mui/icons-material/AddAPhoto';
import CloseIcon from '@mui/icons-material/Close';
import {
  MAX_PORTFOLIO_IMAGES,
  type MediaResponse,
  type MyProfileResponse,
  type PortfolioItemResponse,
  portfolioItemSchema,
  TRADES,
  type TradeSlug,
} from '@jobs/contracts';
import { mediaSrc } from '@/lib/media';
import { profileApi } from '../api/profile.api';
import { errorMessage, useStepSave } from '../hooks/useStepSave';
import DistrictField from './DistrictField';
import PhotoInput from './PhotoInput';

// Años para elegir: del actual hacia atrás (se calcula en el navegador al abrir el diálogo).
const yearOptions = () => {
  const current = new Date().getFullYear();
  return Array.from({ length: 41 }, (_, i) => current - i);
};

type Props = {
  open: boolean;
  /** null = trabajo nuevo. */
  work: PortfolioItemResponse | null;
  profile: MyProfileResponse;
  onClose: () => void;
  onSaved: (p: MyProfileResponse) => void;
};

/** Agregar o editar un trabajo: primero las fotos (lo más fácil para el maestro), luego los datos. */
export default function WorkDialog(props: Props) {
  // key: el formulario arranca limpio cada vez que se abre con otro trabajo.
  return props.open ? <WorkForm key={props.work?.id ?? 'new'} {...props} /> : null;
}

function WorkForm({ work, profile, onClose, onSaved }: Props) {
  const fullScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'));
  const [images, setImages] = useState<MediaResponse[]>(work?.images ?? []);
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [values, setValues] = useState({
    title: work?.title ?? '',
    description: work?.description ?? '',
    tradeSlug: (work?.tradeSlug ?? profile.trades[0]?.slug ?? null) as TradeSlug | null,
    districtUbigeo: work?.districtUbigeo ?? profile.districtUbigeo,
    year: work?.year ?? null,
  });
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const { saving, error, fieldErrors, save } = useStepSave((p) => {
    onSaved(p);
    onClose();
  });
  const errors = { ...fieldErrors, ...localErrors };
  const room = MAX_PORTFOLIO_IMAGES - images.length - uploading;
  // Primero los oficios del perfil, luego el resto.
  const tradeOptions = [
    ...profile.trades.map((t) => ({ slug: t.slug, name: t.name })),
    ...TRADES.filter((t) => !profile.trades.some((p) => p.slug === t.slug)),
  ];

  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setLocalErrors((prev) => ({ ...prev, [key]: '' }));
  };

  /** Sube las fotos de a una (en orden); si una falla, sigue con las demás. */
  const handlePhotos = async (files: File[]) => {
    const batch = files.slice(0, Math.max(0, room));
    if (files.length > batch.length) setUploadError(`Máximo ${MAX_PORTFOLIO_IMAGES} fotos por trabajo.`);
    else setUploadError(null);
    setLocalErrors((prev) => ({ ...prev, imageIds: '' }));
    setUploading((n) => n + batch.length);
    for (const file of batch) {
      try {
        const media = await profileApi.uploadPhoto(file);
        setImages((prev) => (prev.some((m) => m.id === media.id) ? prev : [...prev, media]));
      } catch (err) {
        setUploadError(errorMessage(err));
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    event.stopPropagation(); // por si algún día se monta dentro de otro <form>
    const parsed = portfolioItemSchema.safeParse({ ...values, imageIds: images.map((m) => m.id) });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message;
      setLocalErrors(next);
      return;
    }
    void save(() => (work ? profileApi.updateWork(work.id, parsed.data) : profileApi.addWork(parsed.data)));
  };

  return (
    <Dialog
      open
      onClose={saving ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={fullScreen}
      aria-labelledby="work-dialog-title"
      slotProps={{ paper: { component: 'form', onSubmit: handleSubmit } }}
    >
      <DialogTitle id="work-dialog-title" sx={{ pr: 6 }}>
        {work ? 'Editar trabajo' : 'Agregar un trabajo'}
        <IconButton aria-label="Cerrar" onClick={onClose} disabled={saving} sx={{ position: 'absolute', right: 12, top: 12 }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Typography sx={{ fontWeight: 600 }}>Fotos del trabajo</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
          Del antes, durante o terminado. La primera es la portada. Hasta {MAX_PORTFOLIO_IMAGES}.
        </Typography>

        <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {images.map((img, index) => (
            <Box
              key={img.id}
              sx={{ position: 'relative', aspectRatio: '1', borderRadius: 1.5, overflow: 'hidden', bgcolor: 'action.hover' }}
            >
              <Box
                component="img"
                src={mediaSrc(img.url)}
                alt={`Foto ${index + 1}`}
                sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              {index === 0 && <Chip label="Portada" size="small" color="primary" sx={{ position: 'absolute', left: 6, bottom: 6 }} />}
              <IconButton
                aria-label={`Quitar foto ${index + 1}`}
                size="small"
                onClick={() => setImages((prev) => prev.filter((m) => m.id !== img.id))}
                sx={{
                  position: 'absolute',
                  top: 4,
                  right: 4,
                  bgcolor: 'rgba(0,0,0,0.6)',
                  color: 'common.white',
                  '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' },
                }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
          ))}
          {Array.from({ length: uploading }, (_, i) => (
            <Box
              key={`up-${i}`}
              sx={{ aspectRatio: '1', borderRadius: 1.5, display: 'grid', placeItems: 'center', bgcolor: 'action.hover' }}
            >
              <CircularProgress size={28} aria-label="Subiendo foto" />
            </Box>
          ))}
          {room > 0 && (
            <ButtonBase
              component="label"
              sx={{
                aspectRatio: '1',
                borderRadius: 1.5,
                border: 2,
                borderStyle: 'dashed',
                borderColor: errors.imageIds ? 'error.main' : 'divider',
                flexDirection: 'column',
                gap: 0.5,
                color: 'text.secondary',
                '&:hover': { borderColor: 'primary.main', color: 'text.primary' },
              }}
            >
              <AddAPhotoIcon />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {images.length ? 'Más fotos' : 'Subir fotos'}
              </Typography>
              <PhotoInput multiple onPick={(files) => void handlePhotos(files)} />
            </ButtonBase>
          )}
        </Box>
        {(errors.imageIds || uploadError) && (
          <Alert severity="error" sx={{ mt: 1.5 }}>
            {errors.imageIds || uploadError}
          </Alert>
        )}

        <Grid container spacing={2} sx={{ mt: 2 }}>
          <Grid size={12}>
            <TextField
              label="¿Qué hiciste?"
              placeholder="Ej.: Casa de 2 pisos en La Pampa"
              value={values.title}
              onChange={(e) => set('title', e.target.value)}
              error={!!errors.title}
              helperText={errors.title}
              slotProps={{ htmlInput: { maxLength: 120 } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 7 }}>
            <TextField
              select
              label="Oficio"
              value={values.tradeSlug ?? ''}
              onChange={(e) => set('tradeSlug', (e.target.value || null) as TradeSlug | null)}
            >
              <MenuItem value="">
                <em>Sin especificar</em>
              </MenuItem>
              {tradeOptions.map((t) => (
                <MenuItem key={t.slug} value={t.slug}>
                  {t.name}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 5 }}>
            <TextField
              select
              label="Año"
              value={values.year ?? ''}
              onChange={(e) => set('year', e.target.value ? Number(e.target.value) : null)}
            >
              <MenuItem value="">
                <em>No recuerdo</em>
              </MenuItem>
              {yearOptions().map((y) => (
                <MenuItem key={y} value={y}>
                  {y}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={12}>
            <DistrictField
              label="Distrito de la obra"
              value={values.districtUbigeo}
              currentName={work?.districtName ?? profile.districtName}
              onChange={(code) => set('districtUbigeo', code)}
              error={errors.districtUbigeo}
            />
          </Grid>
          <Grid size={12}>
            <TextField
              label="Detalles (opcional)"
              placeholder="Ej.: Hice estructuras, muros y tarrajeo. Duró 4 meses."
              multiline
              minRows={2}
              value={values.description}
              onChange={(e) => set('description', e.target.value)}
              error={!!errors.description}
              helperText={errors.description}
              slotProps={{ htmlInput: { maxLength: 1000 } }}
            />
          </Grid>
        </Grid>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Stack direction="row" spacing={1}>
          <Button color="inherit" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={saving || uploading > 0}>
            {saving ? 'Guardando…' : uploading > 0 ? 'Subiendo fotos…' : 'Guardar trabajo'}
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  );
}
