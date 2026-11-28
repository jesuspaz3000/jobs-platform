'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import PlaceChip from '@/components/ui/PlaceChip';
import { routes } from '@/config/routes';
import { useRegionDistricts, useRegionStore } from '@/features/region';
import { brand } from '@/theme/palette';

const chipSx = {
  height: 42,
  px: 1,
  fontSize: '0.95rem',
  bgcolor: 'rgba(255,255,255,0.08)',
  color: 'common.white',
  border: 1,
  borderColor: 'rgba(255,255,255,0.18)',
  '& .MuiChip-icon': { color: 'primary.main' },
  '&:hover': { bgcolor: 'primary.main', color: 'primary.contrastText' },
  '&:hover .MuiChip-icon': { color: 'primary.contrastText' },
} as const;

// Distritos de la zona elegida (ubigeo en ?distrito=): atajo al listado filtrado.
// Sin zona elegida invita a elegirla. Fondo "plano azul" de obra (fijo en ambos modos).
export default function DistrictsSection() {
  const hydrated = useRegionStore((s) => s.hydrated);
  const openDialog = useRegionStore((s) => s.openDialog);
  const { region, status, items } = useRegionDistricts();

  return (
    <Box
      component="section"
      sx={{
        py: { xs: 7, md: 9 },
        color: 'common.white',
        bgcolor: brand.steel,
        backgroundImage: `linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)`,
        backgroundSize: '24px 24px',
      }}
    >
      <Container maxWidth="lg" sx={{ textAlign: 'center' }}>
        <Typography variant="overline" sx={{ color: 'primary.main' }}>
          {region ? `${region.provinceName} · ${region.departmentName}` : 'Tu zona'}
        </Typography>
        <Typography variant="h2" sx={{ fontSize: { xs: '2rem', md: '2.6rem' }, mt: 0.5 }}>
          {region ? `Avisos en los distritos de ${region.provinceName}` : 'Encuentra avisos cerca de tu obra'}
        </Typography>
        <Typography sx={{ mt: 1.5, color: 'grey.400' }}>
          {region
            ? 'Toca un distrito para ver sus avisos.'
            : 'Elige tu departamento y provincia (o usa tu ubicación) para ver los distritos de tu zona.'}
        </Typography>

        <Stack direction="row" useFlexGap sx={{ mt: 4, flexWrap: 'wrap', justifyContent: 'center', gap: 1.5 }}>
          {!hydrated || (region && status === 'loading') ? (
            Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} variant="rounded" width={140} height={42} sx={{ borderRadius: 5, bgcolor: 'rgba(255,255,255,0.08)' }} />
            ))
          ) : !region ? (
            <Button variant="contained" size="large" startIcon={<MyLocationIcon />} onClick={openDialog}>
              Elegir mi zona
            </Button>
          ) : status === 'error' ? (
            <Typography sx={{ color: 'grey.400' }}>No se pudieron cargar los distritos. Recarga la página.</Typography>
          ) : (
            items.map((d) => (
              <PlaceChip key={d.code} href={`${routes.posts}?distrito=${d.code}`} label={d.name} sx={chipSx} />
            ))
          )}
        </Stack>
      </Container>
    </Box>
  );
}
