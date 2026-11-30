'use client';

import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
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
import DistrictField from '@/components/forms/DistrictField';
import PhotoPicker from '@/components/forms/PhotoPicker';
import { profileApi } from '../api/profile.api';
import { useStepSave } from '../hooks/useStepSave';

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
  // Primero los oficios del perfil, luego el resto.
  const tradeOptions = [
    ...profile.trades.map((t) => ({ slug: t.slug, name: t.name })),
    ...TRADES.filter((t) => !profile.trades.some((p) => p.slug === t.slug)),
  ];

  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setLocalErrors((prev) => ({ ...prev, [key]: '' }));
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

        <PhotoPicker
          images={images}
          onChange={(update) => {
            setImages(update);
            setLocalErrors((prev) => ({ ...prev, imageIds: '' }));
          }}
          max={MAX_PORTFOLIO_IMAGES}
          onUploadingChange={setUploading}
          error={errors.imageIds}
        />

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
