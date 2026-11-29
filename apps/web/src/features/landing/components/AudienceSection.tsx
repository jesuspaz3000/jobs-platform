import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckIcon from '@mui/icons-material/Check';
import HomeWorkIcon from '@mui/icons-material/HomeWork';
import HandymanIcon from '@mui/icons-material/Handyman';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';
import { brand } from '@/theme/palette';
import SectionHeading from './SectionHeading';

const AUDIENCES = [
  {
    icon: <HomeWorkIcon fontSize="large" />,
    title: '¿Tienes una obra o un trabajo?',
    who: 'Clientes, maestros contratistas, empresas',
    points: [
      'Publica que necesitas operarios, ayudantes, un maestro de obra o un ingeniero',
      'Sube fotos de lo que quieres hacer: ampliación, techo, acabados, cerco…',
      'Indica distrito, pago por día, por semana o por obra',
      'Arma tu cuadrilla: pide varios trabajadores en un mismo aviso',
    ],
    cta: { label: 'Publicar que necesito personal', href: `${routes.newPost}?type=HIRING` },
    dark: false,
  },
  {
    icon: <HandymanIcon fontSize="large" />,
    title: '¿Buscas chamba?',
    who: 'Maestros, operarios, ayudantes, especialistas y profesionales',
    points: [
      'Avisa que estás disponible y desde cuándo',
      'Muestra tus oficios, tu experiencia y fotos de trabajos anteriores',
      'Revisa los avisos de “Se necesita” de tu distrito',
      'Te contactan por el chat de la página o por WhatsApp',
    ],
    cta: { label: 'Publicar que estoy disponible', href: `${routes.newPost}?type=AVAILABLE` },
    dark: true,
  },
];

export default function AudienceSection() {
  return (
    <Box component="section" sx={{ py: { xs: 7, md: 10 } }}>
      <Container maxWidth="lg">
        <SectionHeading
          eyebrow="Para todos en la obra"
          title="Una sola página, dos formas de usarla"
          subtitle="Con una misma cuenta puedes buscar personal para tu obra o publicar que estás disponible para trabajar."
          align="center"
        />
        <Grid container spacing={3} sx={{ mt: 5 }}>
          {AUDIENCES.map((a) => (
            <Grid key={a.title} size={{ xs: 12, md: 6 }}>
              <Card
                sx={{
                  height: '100%',
                  p: { xs: 3, md: 4 },
                  display: 'flex',
                  flexDirection: 'column',
                  bgcolor: a.dark ? brand.steel : 'background.paper',
                  color: a.dark ? 'common.white' : 'text.primary',
                  borderColor: a.dark ? brand.steel : 'divider',
                }}
              >
                <Box
                  sx={{
                    width: 60,
                    height: 60,
                    borderRadius: 2,
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                  }}
                >
                  {a.icon}
                </Box>
                <Typography variant="h3" sx={{ mt: 2.5, fontSize: '1.9rem' }}>
                  {a.title}
                </Typography>
                <Typography sx={{ mt: 0.5, color: a.dark ? 'grey.400' : 'text.secondary' }}>{a.who}</Typography>
                <Stack component="ul" spacing={1.25} sx={{ mt: 3, mb: 4, p: 0, listStyle: 'none' }}>
                  {a.points.map((p) => (
                    <Stack key={p} component="li" direction="row" spacing={1.25}>
                      <CheckIcon sx={{ color: a.dark ? 'primary.main' : 'warning.main', mt: '2px' }} />
                      <Typography>{p}</Typography>
                    </Stack>
                  ))}
                </Stack>
                <Box sx={{ mt: 'auto' }}>
                  <Button
                    component={Link}
                    href={a.cta.href}
                    variant="contained"
                    color={a.dark ? 'primary' : 'secondary'}
                    endIcon={<ArrowForwardIcon />}
                  >
                    {a.cta.label}
                  </Button>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
