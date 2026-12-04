'use client';

import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import { experienceLabel, type MyProfileResponse, updateProfileSchema } from '@jobs/contracts';
import DistrictField from '@/components/forms/DistrictField';
import PhotoInput from '@/components/forms/PhotoInput';
import { mediaSrc } from '@/lib/media';
import { profileApi } from '../../api/profile.api';
import { errorMessage, useStepSave } from '../../hooks/useStepSave';
import StepActions from '../StepActions';

type Props = {
  profile: MyProfileResponse;
  /** Guardó el paso: pasa al siguiente. */
  onSaved: (p: MyProfileResponse) => void;
  /** Cambió algo sin terminar el paso (la foto se guarda apenas se sube). */
  onUpdated: (p: MyProfileResponse) => void;
  onBack: () => void;
  /** Abierto desde el perfil (diálogo): "Cancelar" y "Guardar cambios". */
  inDialog?: boolean;
};

/** Frase sugerida a partir del oficio con más experiencia: "Albañil con 6 a 10 años de experiencia". */
function suggestHeadline(profile: MyProfileResponse): string | null {
  const main = profile.trades[0];
  if (!main) return null;
  const name = main.name.split(' (')[0];
  const years = experienceLabel(main.yearsExperience);
  return years ? `${name} con ${years.toLowerCase()} de experiencia` : name;
}

/** Paso 3: foto, nombre, frase de presentación, distrito y datos rápidos (sí/no). */
export default function AboutStep({ profile, onSaved, onUpdated, onBack, inDialog }: Props) {
  const [values, setValues] = useState({
    firstName: profile.firstName,
    lastName: profile.lastName,
    headline: profile.headline ?? '',
    bio: profile.bio ?? '',
    districtUbigeo: profile.districtUbigeo,
    isAvailable: profile.isAvailable,
    hasOwnTools: profile.hasOwnTools,
    showWhatsapp: profile.showWhatsapp,
  });
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const [photo, setPhoto] = useState<{ uploading: boolean; error: string | null }>({ uploading: false, error: null });
  const { saving, error, fieldErrors, save } = useStepSave(onSaved);
  const errors = { ...fieldErrors, ...localErrors };
  const suggestion = suggestHeadline(profile);

  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setLocalErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const handlePhoto = async ([file]: File[]) => {
    setPhoto({ uploading: true, error: null });
    try {
      const media = await profileApi.uploadPhoto(file);
      onUpdated(await profileApi.update({ avatarId: media.id }));
      setPhoto({ uploading: false, error: null });
    } catch (err) {
      setPhoto({ uploading: false, error: errorMessage(err) });
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = updateProfileSchema.safeParse(values);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message;
      setLocalErrors(next);
      return;
    }
    setLocalErrors({});
    void save(() => profileApi.update(parsed.data));
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Typography variant="h5" component="h2">
        Cuéntales quién eres
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>Una foto tuya da confianza: los clientes contratan a quien pueden ver.</Typography>

      {/* Foto de perfil: se guarda apenas se sube. */}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} sx={{ mt: 3, alignItems: { sm: 'center' } }}>
        <Box sx={{ position: 'relative', alignSelf: { xs: 'center', sm: 'auto' } }}>
          <Avatar
            src={mediaSrc(profile.avatar?.url)}
            alt="Tu foto"
            sx={{ width: 112, height: 112, fontSize: 40, bgcolor: 'action.selected', color: 'text.secondary' }}
          >
            <PhotoCameraIcon fontSize="large" />
          </Avatar>
          {photo.uploading && (
            <CircularProgress size={120} thickness={2} sx={{ position: 'absolute', top: -4, left: -4 }} aria-label="Subiendo foto" />
          )}
        </Box>
        <Box>
          <Button component="label" variant="outlined" color="secondary" startIcon={<PhotoCameraIcon />} disabled={photo.uploading}>
            {photo.uploading ? 'Subiendo…' : profile.avatar ? 'Cambiar foto' : 'Subir mi foto'}
            <PhotoInput onPick={(files) => void handlePhoto(files)} />
          </Button>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
            De frente, con buena luz. Puede ser con tu ropa de trabajo.
          </Typography>
        </Box>
      </Stack>
      {photo.error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {photo.error}
        </Alert>
      )}

      <Grid container spacing={2} sx={{ mt: 2 }}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            label="Nombres"
            value={values.firstName}
            onChange={(e) => set('firstName', e.target.value)}
            error={!!errors.firstName}
            helperText={errors.firstName}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            label="Apellidos"
            value={values.lastName}
            onChange={(e) => set('lastName', e.target.value)}
            error={!!errors.lastName}
            helperText={errors.lastName}
          />
        </Grid>
        <Grid size={12}>
          <TextField
            label="Frase que te presenta"
            placeholder="Ej.: Maestro de obra con 15 años en casas de material noble"
            value={values.headline}
            onChange={(e) => set('headline', e.target.value)}
            error={!!errors.headline}
            helperText={errors.headline ?? `${values.headline.length}/120`}
            slotProps={{ htmlInput: { maxLength: 120 } }}
          />
          {suggestion && values.headline !== suggestion && (
            <Button size="small" startIcon={<AutoFixHighIcon />} onClick={() => set('headline', suggestion)} sx={{ mt: 0.5 }}>
              Usar: “{suggestion}”
            </Button>
          )}
        </Grid>
        <Grid size={12}>
          <DistrictField
            label="Distrito donde vives o trabajas"
            value={values.districtUbigeo}
            currentName={profile.districtName}
            onChange={(code) => set('districtUbigeo', code)}
            error={errors.districtUbigeo}
          />
        </Grid>
        <Grid size={12}>
          <TextField
            label="Sobre ti (opcional)"
            placeholder="Ej.: Trabajo con mi cuadrilla de 3 personas. Hago casas, ampliaciones y acabados. Cumplo con los plazos."
            multiline
            minRows={3}
            value={values.bio}
            onChange={(e) => set('bio', e.target.value)}
            error={!!errors.bio}
            helperText={errors.bio ?? `${values.bio.length}/1000`}
            slotProps={{ htmlInput: { maxLength: 1000 } }}
          />
        </Grid>
      </Grid>

      <Stack sx={{ mt: 2 }}>
        <FormControlLabel
          control={<Switch checked={values.isAvailable} onChange={(e) => set('isAvailable', e.target.checked)} />}
          label="Estoy buscando trabajo ahora (aparezco en “Trabajadores”)"
        />
        <FormControlLabel
          control={<Switch checked={values.hasOwnTools} onChange={(e) => set('hasOwnTools', e.target.checked)} />}
          label="Tengo herramientas propias"
        />
        <FormControlLabel
          control={<Switch checked={values.showWhatsapp} onChange={(e) => set('showWhatsapp', e.target.checked)} />}
          label="Mostrar mi WhatsApp en mi perfil (solo a quienes ingresan con su cuenta)"
        />
      </Stack>

      <StepActions saving={saving} error={error} onBack={onBack} inDialog={inDialog} />
    </form>
  );
}
