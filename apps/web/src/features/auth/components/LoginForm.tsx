'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { loginSchema } from '@jobs/contracts';
import TextLink from '@/components/ui/TextLink';
import { routes } from '@/config/routes';
import { useZodForm } from '@/hooks/useZodForm';
import { authApi } from '../api/auth.api';
import { afterLoginPath, withNext } from '../redirect';
import { useAuthStore } from '../store';
import PasswordField from './PasswordField';

export default function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get('next');
  const { status, user, setUser } = useAuthStore();

  // Si ya tiene sesión (ej. volvió atrás al login), lo manda a su destino.
  useEffect(() => {
    if (status === 'authenticated' && user) router.replace(afterLoginPath(user, next));
  }, [status, user, next, router]);

  const { values, setField, fieldErrors, formError, submitting, handleSubmit } = useZodForm(
    loginSchema,
    { identifier: '', password: '' },
    async (input) => {
      const me = await authApi.login(input);
      setUser(me.user);
      router.replace(afterLoginPath(me.user, next));
      router.refresh();
    },
  );

  return (
    <Stack component="form" noValidate onSubmit={handleSubmit} spacing={2.5}>
      <div>
        <Typography variant="h4" component="h1">
          Ingresar
        </Typography>
        <Typography sx={{ mt: 0.5, color: 'text.secondary' }}>Con tu celular o tu correo.</Typography>
      </div>

      {formError && <Alert severity="error">{formError}</Alert>}

      <TextField
        label="Celular o correo"
        name="identifier"
        autoComplete="new-username"
        autoFocus
        value={values.identifier}
        onChange={setField('identifier')}
        error={!!fieldErrors.identifier}
        helperText={fieldErrors.identifier ?? 'Ej.: 987 654 321'}
      />
      <PasswordField
        label="Contraseña"
        name="password"
        autoComplete="new-password"
        value={values.password}
        onChange={setField('password')}
        error={!!fieldErrors.password}
        helperText={fieldErrors.password}
      />

      <Typography variant="body2" sx={{ textAlign: 'right' }}>
        <TextLink href={routes.forgotPassword}>¿Olvidaste tu contraseña?</TextLink>
      </Typography>

      <Button type="submit" variant="contained" size="large" disabled={submitting} fullWidth>
        {submitting ? 'Ingresando…' : 'Ingresar'}
      </Button>

      <Typography variant="body2" sx={{ textAlign: 'center' }}>
        ¿No tienes cuenta? <TextLink href={withNext(routes.register, next)}>Regístrate gratis</TextLink>
      </Typography>
    </Stack>
  );
}
