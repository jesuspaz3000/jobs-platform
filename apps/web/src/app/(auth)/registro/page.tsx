import type { Metadata } from 'next';
import Typography from '@mui/material/Typography';
import TextLink from '@/components/ui/TextLink';
import { routes } from '@/config/routes';

export const metadata: Metadata = { title: 'Crear cuenta' };

// Próximo paso: RegisterForm (feature auth) contra POST /auth/register.
export default function RegisterPage() {
  return (
    <>
      <Typography variant="h4" component="h1">
        Crear cuenta
      </Typography>
      <Typography sx={{ mt: 1, color: 'text.secondary' }}>
        El formulario de registro está en construcción.
      </Typography>
      <Typography variant="body2" sx={{ mt: 3 }}>
        ¿Ya tienes cuenta? <TextLink href={routes.login}>Ingresa aquí</TextLink>
      </Typography>
    </>
  );
}
