import Image from 'next/image';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import BrandLogo from '@/components/ui/BrandLogo';
import ColorModeToggle from '@/components/ui/ColorModeToggle';
import HazardStripe from '@/components/ui/HazardStripe';
import { brand } from '@/theme/palette';

// Layout de ingreso / registro: formulario a la izquierda, ilustración de obra a la derecha (escritorio).
export default function AuthLayout({ children }: LayoutProps<'/'>) {
  return (
    <Box component="main" sx={{ minHeight: '100dvh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', p: { xs: 2, sm: 4 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <BrandLogo />
          <ColorModeToggle />
        </Box>
        <Box sx={{ flexGrow: 1, display: 'grid', placeItems: 'center', py: 4 }}>
          <Paper variant="outlined" sx={{ width: '100%', maxWidth: 460, p: { xs: 3, sm: 4 } }}>
            {children}
          </Paper>
        </Box>
      </Box>

      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          bgcolor: brand.asphalt,
          color: 'common.white',
        }}
      >
        <HazardStripe height={10} />
        <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', p: 6 }}>
          <Typography variant="h2" sx={{ fontSize: '2.6rem' }}>
            Trabajo de construcción{' '}
            <Box component="span" sx={{ color: 'primary.main' }}>
              cerca de ti
            </Box>
          </Typography>
          <Typography sx={{ mt: 1.5, color: 'grey.400', maxWidth: 440 }}>
            Maestros, operarios, ayudantes y profesionales a un mensaje de distancia.
          </Typography>
          <Box sx={{ mt: 4, maxWidth: 520 }}>
            <Image
              src="/images/hero-obra.svg"
              alt=""
              width={640}
              height={520}
              style={{ width: '100%', height: 'auto' }}
            />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
