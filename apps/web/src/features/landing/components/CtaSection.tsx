import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import HazardStripe from '@/components/ui/HazardStripe';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';
import { brand } from '@/theme/palette';

export default function CtaSection() {
  return (
    <Box component="section">
      <HazardStripe height={12} />
      <Box sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', py: { xs: 6, md: 8 } }}>
        <Container maxWidth="md" sx={{ textAlign: 'center' }}>
          <Typography variant="h2" sx={{ fontSize: { xs: '2rem', md: '2.75rem' } }}>
            ¿Listo para empezar?
          </Typography>
          <Typography sx={{ mt: 1.5, fontSize: '1.1rem' }}>
            Crea tu cuenta gratis y publica tu primer aviso en menos de 2 minutos.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 4, justifyContent: 'center' }}>
            {/* La banda es amarilla en ambos modos: los botones usan colores fijos de marca. */}
            <Button
              component={Link}
              href={routes.register}
              variant="contained"
              size="large"
              sx={{ bgcolor: brand.asphalt, color: 'common.white', '&:hover': { bgcolor: brand.steelLight } }}
            >
              Crear cuenta gratis
            </Button>
            <Button
              component={Link}
              href={routes.posts}
              variant="outlined"
              size="large"
              sx={{ color: brand.asphalt, borderColor: brand.asphalt, '&:hover': { borderColor: brand.asphalt, bgcolor: 'rgba(0,0,0,0.06)' } }}
            >
              Ver trabajos publicados
            </Button>
          </Stack>
        </Container>
      </Box>
    </Box>
  );
}
