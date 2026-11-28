import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import HazardStripe from '@/components/ui/HazardStripe';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';

export default function NotFound() {
  return (
    <Box component="main" sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <HazardStripe height={14} />
      <Box sx={{ flexGrow: 1, display: 'grid', placeItems: 'center', textAlign: 'center', p: 3 }}>
        <Box>
          <Typography variant="h1" sx={{ fontSize: { xs: '5rem', md: '7rem' }, color: 'primary.main' }}>
            404
          </Typography>
          <Typography variant="h4" component="h2">
            Zona en obra: esta página no existe
          </Typography>
          <Button component={Link} href={routes.home} variant="contained" size="large" sx={{ mt: 4 }}>
            Volver al inicio
          </Button>
        </Box>
      </Box>
      <HazardStripe height={14} />
    </Box>
  );
}
