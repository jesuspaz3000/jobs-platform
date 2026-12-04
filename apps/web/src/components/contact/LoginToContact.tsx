'use client';

import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import LoginIcon from '@mui/icons-material/Login';
import Link from '@/components/ui/Link';
import TextLink from '@/components/ui/TextLink';
import { routes } from '@/config/routes';
import { withNext } from '@/features/auth';

/** Los avisos se miran sin cuenta; para contactar hay que ingresar (y vuelve a la misma página). */
export default function LoginToContact({ next }: { next: string }) {
  return (
    <Stack spacing={0.75} sx={{ flexGrow: 1 }}>
      <Button component={Link} href={withNext(routes.login, next)} size="large" variant="contained" startIcon={<LoginIcon />}>
        Ingresa para contactar
      </Button>
      <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center' }}>
        ¿No tienes cuenta? <TextLink href={withNext(routes.register, next)}>Créala gratis en un minuto</TextLink>
      </Typography>
    </Stack>
  );
}
