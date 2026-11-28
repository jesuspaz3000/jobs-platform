'use client';

import Chip from '@mui/material/Chip';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import PlaceIcon from '@mui/icons-material/Place';
import { useRegionStore } from '../store';

// Muestra la zona elegida y permite cambiarla. tone="dark": sobre fondos oscuros (hero).
export default function RegionChip({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const region = useRegionStore((s) => s.region);
  const openDialog = useRegionStore((s) => s.openDialog);

  const label = region ? `${region.provinceName} · ${region.departmentName}` : 'Elige tu zona';

  return (
    <Chip
      icon={<PlaceIcon />}
      label={
        <>
          {label}
          <KeyboardArrowDownIcon sx={{ fontSize: 18, ml: 0.25, verticalAlign: 'middle' }} />
        </>
      }
      onClick={openDialog}
      aria-label={region ? `Zona: ${label}. Cambiar zona` : 'Elegir tu zona'}
      sx={
        tone === 'dark'
          ? {
              bgcolor: 'rgba(245,179,1,0.14)',
              color: 'primary.main',
              '& .MuiChip-icon': { color: 'primary.main' },
              '&:hover': { bgcolor: 'rgba(245,179,1,0.24)' },
            }
          : { '& .MuiChip-icon': { color: 'warning.main' } }
      }
    />
  );
}
