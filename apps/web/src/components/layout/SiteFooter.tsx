import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import BrandLogo from '@/components/ui/BrandLogo';
import HazardStripe from '@/components/ui/HazardStripe';
import TextLink from '@/components/ui/TextLink';
import { APP_NAME, LAUNCH_REGION_LABEL } from '@/config/site';
import { routes } from '@/config/routes';
import { brand } from '@/theme/palette';

const LINKS = [
  {
    title: 'Avisos',
    items: [
      { label: 'Ver todos los avisos', href: routes.posts },
      { label: 'Se necesita personal', href: `${routes.posts}?type=HIRING` },
      { label: 'Trabajadores disponibles', href: `${routes.posts}?type=AVAILABLE` },
    ],
  },
  {
    title: 'Tu cuenta',
    items: [
      { label: 'Crear cuenta', href: routes.register },
      { label: 'Ingresar', href: routes.login },
      { label: 'Publicar aviso', href: routes.newPost },
    ],
  },
];

export default function SiteFooter() {
  return (
    <Box component="footer" sx={{ bgcolor: brand.steel, color: 'grey.300', mt: 'auto' }}>
      <HazardStripe height={8} />
      <Container maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 6 }}>
            <BrandLogo inverted />
            <Typography variant="body2" sx={{ mt: 2, maxWidth: 380 }}>
              La bolsa de trabajo de construcción del Perú. Conecta a quienes necesitan una obra con maestros,
              operarios, ayudantes y profesionales de su zona. Empezamos en {LAUNCH_REGION_LABEL}; pronto en más
              provincias.
            </Typography>
          </Grid>
          {LINKS.map((group) => (
            <Grid key={group.title} size={{ xs: 6, md: 3 }}>
              <Typography variant="overline" sx={{ color: 'primary.main' }}>
                {group.title}
              </Typography>
              <Stack spacing={1} sx={{ mt: 1 }}>
                {group.items.map((item) => (
                  <TextLink key={item.href} href={item.href} color="inherit" variant="body2">
                    {item.label}
                  </TextLink>
                ))}
              </Stack>
            </Grid>
          ))}
        </Grid>
        <Typography variant="caption" component="p" sx={{ mt: 5, color: 'grey.500' }}>
          {/* Sin new Date(): con cacheComponents la página es estática y el año quedaría congelado. */}
          © {APP_NAME}. Hecho en el Perú.
        </Typography>
      </Container>
    </Box>
  );
}
