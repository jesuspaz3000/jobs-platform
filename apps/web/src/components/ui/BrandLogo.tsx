import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import EngineeringIcon from '@mui/icons-material/Engineering';
import Link from '@/components/ui/Link';
import { APP_NAME } from '@/config/site';
import { routes } from '@/config/routes';

// Logo: casco en un bloque amarillo + nombre en tipografía condensada.
export default function BrandLogo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Box
      component={Link}
      href={routes.home}
      aria-label={`${APP_NAME}: inicio`}
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.25, color: 'inherit', textDecoration: 'none' }}
    >
      <Box
        sx={{
          width: 40,
          height: 40,
          borderRadius: 1.5,
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
        }}
      >
        <EngineeringIcon />
      </Box>
      <Typography
        component="span"
        sx={{
          fontFamily: 'var(--font-heading)',
          fontWeight: 800,
          fontSize: '1.45rem',
          textTransform: 'uppercase',
          lineHeight: 1,
          color: inverted ? 'common.white' : 'text.primary',
        }}
      >
        {APP_NAME}
      </Typography>
    </Box>
  );
}
