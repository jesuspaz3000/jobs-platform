import type { Metadata } from 'next';
import Typography from '@mui/material/Typography';
import TextLink from '@/components/ui/TextLink';
import { routes } from '@/config/routes';

export const metadata: Metadata = { title: 'Ingresar' };

// Próximo paso: LoginForm (feature auth) contra POST /auth/login.
export default function LoginPage() {
  return (
    <>
      <Typography variant="h4" component="h1">
        Ingresar
      </Typography>
      <Typography sx={{ mt: 1, color: 'text.secondary' }}>
        El formulario de ingreso está en construcción.
      </Typography>
      <Typography variant="body2" sx={{ mt: 3 }}>
        ¿No tienes cuenta? <TextLink href={routes.register}>Regístrate gratis</TextLink>
      </Typography>
    </>
  );
}
