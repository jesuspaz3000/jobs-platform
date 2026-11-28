import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { CAMANA_DISTRICTS } from '@jobs/contracts';
import PlaceChip from '@/components/ui/PlaceChip';
import { routes } from '@/config/routes';
import { brand } from '@/theme/palette';

// Distritos de la provincia: atajo al listado filtrado. Fondo "plano azul" de obra.
export default function DistrictsSection() {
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
          Toda la provincia
        </Typography>
        <Typography variant="h2" sx={{ fontSize: { xs: '2rem', md: '2.6rem' }, mt: 0.5 }}>
          Avisos en los 8 distritos de Camaná
        </Typography>
        <Typography sx={{ mt: 1.5, color: 'grey.400' }}>
          Encuentra trabajo o personal cerca de tu obra, del valle a la costa.
        </Typography>
        <Stack direction="row" useFlexGap sx={{ mt: 4, flexWrap: 'wrap', justifyContent: 'center', gap: 1.5 }}>
          {CAMANA_DISTRICTS.map((d) => (
            <PlaceChip
              key={d.code}
              href={`${routes.posts}?distrito=${d.code}`}
              label={d.name}
              sx={{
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
              }}
            />
          ))}
        </Stack>
      </Container>
    </Box>
  );
}
