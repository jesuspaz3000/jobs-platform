'use client';

import { useState, useSyncExternalStore } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { PASSWORD_MIN_LENGTH, resetPasswordSchema } from '@jobs/contracts';
import Link from '@/components/ui/Link';
import TextLink from '@/components/ui/TextLink';
import { routes } from '@/config/routes';
import { useZodForm } from '@/hooks/useZodForm';
import { authApi } from '../api/auth.api';
import { useAuthStore } from '../store';
import PasswordField from './PasswordField';

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};
const readToken = () => new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '';

/** El enlace del correo trae el token después del # (no llega al servidor de la web ni a sus logs). */
export default function ResetPasswordForm() {
  // null = todavía en el servidor: no se sabe si hay token.
  const token = useSyncExternalStore<string | null>(subscribe, readToken, () => null);
  if (token === null) return null;
  return <Form key={token} token={token} />;
}

function Form({ token }: { token: string }) {
  const clear = useAuthStore((s) => s.clear);
  const [done, setDone] = useState(false);
  const { values, setField, fieldErrors, formError, submitting, handleSubmit } = useZodForm(
    resetPasswordSchema,
    { token, password: '' },
    async (input) => {
      await authApi.resetPassword(input);
      // La API cerró todas las sesiones, también la de este navegador.
      clear();
      setDone(true);
    },
  );

  if (done) {
    return (
      <Stack spacing={2.5}>
        <Typography variant="h4" component="h1">
          Contraseña cambiada
        </Typography>
        <Alert severity="success">Ya puedes ingresar con tu nueva contraseña. Cerramos tu sesión en los demás dispositivos.</Alert>
        <Button component={Link} href={routes.login} variant="contained" size="large" fullWidth>
          Ingresar
        </Button>
      </Stack>
    );
  }

  if (!token) {
    return (
      <Stack spacing={2.5}>
        <Typography variant="h4" component="h1">
          Enlace incompleto
        </Typography>
        <Alert severity="warning">Abre el enlace completo desde tu correo o pide uno nuevo.</Alert>
        <Button component={Link} href={routes.forgotPassword} variant="contained" size="large" fullWidth>
          Pedir un enlace nuevo
        </Button>
      </Stack>
    );
  }

  return (
    <Stack component="form" noValidate onSubmit={handleSubmit} spacing={2.5}>
      <Typography variant="h4" component="h1">
        Nueva contraseña
      </Typography>

      {(formError ?? fieldErrors.token) && (
        <Alert severity="error">{fieldErrors.token ? 'El enlace no es válido. Pide uno nuevo.' : formError}</Alert>
      )}

      <PasswordField
        label="Nueva contraseña"
        name="password"
        autoComplete="new-password"
        autoFocus
        value={values.password}
        onChange={setField('password')}
        error={!!fieldErrors.password}
        helperText={fieldErrors.password ?? `Mínimo ${PASSWORD_MIN_LENGTH} caracteres.`}
      />

      <Button type="submit" variant="contained" size="large" disabled={submitting} fullWidth>
        {submitting ? 'Guardando…' : 'Cambiar contraseña'}
      </Button>

      <Typography variant="body2" sx={{ textAlign: 'center' }}>
        <TextLink href={routes.forgotPassword}>Pedir un enlace nuevo</TextLink>
      </Typography>
    </Stack>
  );
}
