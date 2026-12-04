import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import AddAPhotoIcon from '@mui/icons-material/AddAPhoto';
import ChatIcon from '@mui/icons-material/Chat';
import HandshakeIcon from '@mui/icons-material/Handshake';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { brand } from '@/theme/palette';
import SectionHeading from './SectionHeading';

const STEPS = [
  {
    icon: <PersonAddIcon />,
    title: 'Crea tu cuenta',
    text: 'Regístrate gratis con tu correo y tu número de celular. Indica tus oficios si eres trabajador.',
  },
  {
    icon: <AddAPhotoIcon />,
    title: 'Publica tu aviso',
    text: 'Cuenta qué necesitas o qué ofreces, el distrito y el pago. Agrega fotos de la obra o de tus trabajos.',
  },
  {
    icon: <ChatIcon />,
    title: 'Conversa',
    text: 'Recibe mensajes por WhatsApp o deja que los interesados te dejen sus datos. Tú decides si muestras tu número.',
  },
  {
    icon: <HandshakeIcon />,
    title: 'Cierra el trato',
    text: 'Acuerda el trabajo y marca tu aviso como cerrado para que dejen de escribirte.',
  },
];

export default function HowItWorksSection() {
  return (
    <Box component="section" id="how-it-works" sx={{ py: { xs: 7, md: 10 }, scrollMarginTop: 72 }}>
      <Container maxWidth="lg">
        <SectionHeading eyebrow="Cómo funciona" title="En 4 pasos, sin vueltas" align="center" />
        <Grid container spacing={3} sx={{ mt: 5 }}>
          {STEPS.map((step, index) => (
            <Grid key={step.title} size={{ xs: 12, sm: 6, md: 3 }}>
              <Box sx={{ position: 'relative', height: '100%', p: 3, borderRadius: 2, bgcolor: 'background.paper', border: 1, borderColor: 'divider' }}>
                <Typography
                  aria-hidden
                  sx={{
                    position: 'absolute',
                    top: 8,
                    right: 16,
                    fontFamily: 'var(--font-heading)',
                    fontWeight: 800,
                    fontSize: '3.5rem',
                    lineHeight: 1,
                    color: 'divider',
                  }}
                >
                  {String(index + 1).padStart(2, '0')}
                </Typography>
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: brand.steel, // fijo: el ícono amarillo contrasta en ambos modos
                    color: 'primary.main',
                  }}
                >
                  {step.icon}
                </Box>
                <Typography variant="h5" component="h3" sx={{ mt: 2 }}>
                  {step.title}
                </Typography>
                <Typography sx={{ mt: 1, color: 'text.secondary' }}>{step.text}</Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
