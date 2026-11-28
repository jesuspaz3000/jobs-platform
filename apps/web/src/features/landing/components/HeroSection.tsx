import Image from 'next/image';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CampaignIcon from '@mui/icons-material/Campaign';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EngineeringIcon from '@mui/icons-material/Engineering';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import Link from '@/components/ui/Link';
import PlaceChip from '@/components/ui/PlaceChip';
import { routes } from '@/config/routes';
import { brand } from '@/theme/palette';
import QuickSearch from './QuickSearch';

const HIGHLIGHTS = ['Publicar es gratis', 'Contacto directo por WhatsApp', 'Chat dentro de la página', 'Avisos con fotos'];

export default function HeroSection() {
  return (
    <Box
      component="section"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        color: 'common.white',
        bgcolor: brand.asphalt,
        // Cuadrícula tipo plano de obra sobre el asfalto.
        backgroundImage: `linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)`,
        backgroundSize: '32px 32px',
      }}
    >
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
        <Grid container spacing={{ xs: 5, md: 6 }} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 6 }}>
            <PlaceChip
              label="Camaná · Arequipa"
              sx={{ bgcolor: 'rgba(245,179,1,0.14)', color: 'primary.main', '& .MuiChip-icon': { color: 'primary.main' } }}
            />
            <Typography variant="h1" sx={{ mt: 2.5, fontSize: { xs: '2.75rem', sm: '3.5rem', md: '4.25rem' } }}>
              Tu obra necesita{' '}
              <Box component="span" sx={{ color: 'primary.main' }}>
                manos expertas
              </Box>
            </Typography>
            <Typography sx={{ mt: 2.5, fontSize: { xs: '1.05rem', md: '1.2rem' }, color: 'grey.300', maxWidth: 520 }}>
              Publica que necesitas maestros, operarios, ayudantes, ingenieros o arquitectos. Y si eres trabajador,
              avisa que estás disponible: los clientes y contratistas de Camaná te encuentran.
            </Typography>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 4 }}>
              <Button
                component={Link}
                href={`${routes.newPost}?tipo=HIRING`}
                variant="contained"
                size="large"
                startIcon={<CampaignIcon />}
              >
                Necesito personal
              </Button>
              <Button
                component={Link}
                href={`${routes.newPost}?tipo=AVAILABLE`}
                variant="outlined"
                size="large"
                startIcon={<EngineeringIcon />}
                sx={{ color: 'common.white', borderColor: 'rgba(255,255,255,0.4)', '&:hover': { borderColor: 'primary.main' } }}
              >
                Estoy disponible para trabajar
              </Button>
            </Stack>

            <Stack direction="row" useFlexGap sx={{ mt: 3.5, flexWrap: 'wrap', columnGap: 2.5, rowGap: 1 }}>
              {HIGHLIGHTS.map((h) => (
                <Stack key={h} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                  <CheckCircleIcon sx={{ fontSize: 18, color: 'primary.main' }} />
                  <Typography variant="body2" sx={{ color: 'grey.300' }}>
                    {h}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Box sx={{ position: 'relative', maxWidth: 560, mx: 'auto' }}>
              <Image
                src="/images/hero-obra.svg"
                alt="Edificio en construcción con grúa y trabajadores"
                width={640}
                height={520}
                priority
                style={{ width: '100%', height: 'auto' }}
              />
              <SamplePostCard />
            </Box>
          </Grid>
        </Grid>

        <Box sx={{ mt: { xs: 5, md: 7 } }}>
          <Typography variant="overline" sx={{ color: 'grey.400' }}>
            Busca avisos por oficio y distrito
          </Typography>
          <Box sx={{ mt: 1 }}>
            <QuickSearch />
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

/** Tarjeta de ejemplo flotante: muestra cómo se ve un aviso publicado. */
function SamplePostCard() {
  return (
    <Paper
      elevation={8}
      sx={{
        position: { xs: 'relative', sm: 'absolute' },
        left: { sm: -24 },
        bottom: { sm: 12 },
        mt: { xs: 2, sm: 0 },
        p: 2,
        width: { xs: '100%', sm: 290 },
        borderLeft: 6,
        borderColor: 'primary.main',
      }}
    >
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Chip label="Se necesita" size="small" color="primary" />
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          Ejemplo de aviso
        </Typography>
      </Stack>
      <Typography variant="h6" sx={{ mt: 1, lineHeight: 1.2 }}>
        2 ayudantes y 1 operario para techado
      </Typography>
      <Stack direction="row" spacing={1.5} sx={{ mt: 1, color: 'text.secondary' }}>
        <Typography variant="body2">📍 La Pampa</Typography>
        <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
          S/ 80 por día
        </Typography>
      </Stack>
      <Button
        size="small"
        variant="contained"
        startIcon={<WhatsAppIcon />}
        sx={{ mt: 1.5, bgcolor: '#25D366', color: 'common.white', '&:hover': { bgcolor: '#1EBE5A' } }}
        tabIndex={-1}
      >
        Escribir por WhatsApp
      </Button>
    </Paper>
  );
}
