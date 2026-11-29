'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

type Props = {
  saving: boolean;
  error: string | null;
  onBack?: () => void;
  /** Texto del botón principal (por defecto "Guardar y seguir", o "Guardar cambios" en un diálogo). */
  label?: string;
  disabled?: boolean;
  /** Dentro de un diálogo de edición: "Cancelar" en vez de "Atrás" y sin flechas. */
  inDialog?: boolean;
};

/** Pie de cada paso: error (si hay), "Atrás" y el botón principal (submit del formulario del paso). */
export default function StepActions({ saving, error, onBack, label, disabled, inDialog = false }: Props) {
  const mainLabel = label ?? (inDialog ? 'Guardar cambios' : 'Guardar y seguir');
  return (
    <>
      {error && (
        <Alert severity="error" sx={{ mt: 3 }}>
          {error}
        </Alert>
      )}
      <Box sx={{ mt: 4, display: 'flex', gap: 1.5, justifyContent: 'space-between', flexWrap: 'wrap-reverse' }}>
        {onBack ? (
          <Button color="inherit" startIcon={inDialog ? undefined : <ArrowBackIcon />} onClick={onBack} disabled={saving}>
            {inDialog ? 'Cancelar' : 'Atrás'}
          </Button>
        ) : (
          <span />
        )}
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={saving || disabled}
          endIcon={saving ? <CircularProgress size={18} color="inherit" /> : inDialog ? undefined : <ArrowForwardIcon />}
          sx={{ minWidth: { xs: '100%', sm: 220 } }}
        >
          {saving ? 'Guardando…' : mainLabel}
        </Button>
      </Box>
    </>
  );
}
