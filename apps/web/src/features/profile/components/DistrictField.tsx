'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import PlaceIcon from '@mui/icons-material/Place';
import { useRegionStore } from '@/features/region';
import { useDistrictOptions } from '../hooks/useDistrictOptions';

type Props = {
  label: string;
  value: string | null;
  /** Nombre del distrito guardado (por si es de otra provincia que la zona elegida). */
  currentName: string | null;
  onChange: (code: string | null) => void;
  error?: string;
  /** Texto de la opción vacía. */
  emptyLabel?: string;
};

/** Distrito de la zona elegida. Sin zona: invita a elegirla. */
export default function DistrictField({ label, value, currentName, onChange, error, emptyLabel = 'Sin especificar' }: Props) {
  const openRegion = useRegionStore((s) => s.openDialog);
  const { region, options, loading } = useDistrictOptions({ code: value, name: currentName });

  if (!region && options.length === 0) {
    return (
      <Box sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 2, borderStyle: 'dashed' }}>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
          {label}: primero elige tu zona (departamento y provincia).
        </Typography>
        <Button variant="outlined" color="secondary" startIcon={<PlaceIcon />} onClick={openRegion}>
          Elegir mi zona
        </Button>
      </Box>
    );
  }

  return (
    <TextField
      select
      label={label}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value || null)}
      disabled={loading}
      error={!!error}
      helperText={
        error ?? (
          <>
            Distritos de {region?.provinceName ?? 'tu zona'}.{' '}
            <Box component="button" type="button" onClick={openRegion} sx={linkButtonSx}>
              ¿Otra provincia?
            </Box>
          </>
        )
      }
    >
      <MenuItem value="">
        <em>{emptyLabel}</em>
      </MenuItem>
      {options.map((d) => (
        <MenuItem key={d.code} value={d.code}>
          {d.name}
        </MenuItem>
      ))}
    </TextField>
  );
}

const linkButtonSx = {
  p: 0,
  border: 0,
  bgcolor: 'transparent',
  color: 'warning.main',
  font: 'inherit',
  fontWeight: 600,
  cursor: 'pointer',
  textDecoration: 'underline',
} as const;
