'use client';

import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { forgotPasswordSchema } from '@jobs/contracts';
import TextLink from '@/components/ui/TextLink';
import { routes } from '@/config/routes';
import { useZodForm } from '@/hooks/useZodForm';
import { authApi } from '../api/auth.api';

/** Pide el enlace para cambiar la contraseña. El mensaje es el mismo exista o no la cuenta. */
export default function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const { values, setField, fieldErrors, formError, submitting, handleSubmit } = useZodForm(
    forgotPasswordSchema,
    { identifier: '' },
    async (input) => {
      await authApi.forgotPassword(input);
      setSent(true);
    },
  );

  if (sent) {
    return (
      <Stack spacing={2.5}>
        <Typography variant="h4" component="h1">
          Revisa tu correo
        </Typography>
        <Alert severity="success">
          Si hay una cuenta con esos datos y tiene un correo registrado, te enviamos un enlace para cambiar tu contraseña.
          Vence en 30 minutos.
        </Alert>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          ¿No llega? Revisa la carpeta de spam. Si tu cuenta no tiene correo, por ahora no podemos enviarte el enlace.
        </Typography>
        <TextLink href={routes.login}>Volver a ingresar</TextLink>
      </Stack>
    );
  }

  return (
    <Stack component="form" noValidate onSubmit={handleSubmit} spacing={2.5}>
      <div>
        <Typography variant="h4" component="h1">
          ¿Olvidaste tu contraseña?
        </Typography>
        <Typography sx={{ mt: 0.5, color: 'text.secondary' }}>
          Te enviamos un enlace al correo de tu cuenta para que pongas una nueva.
        </Typography>
      </div>

      {formError && <Alert severity="error">{formError}</Alert>}

      <TextField
        label="Celular o correo"
        name="identifier"
        autoComplete="username"
        autoFocus
        value={values.identifier}
        onChange={setField('identifier')}
        error={!!fieldErrors.identifier}
        helperText={fieldErrors.identifier ?? 'Con los que ingresas a tu cuenta.'}
      />

      <Button type="submit" variant="contained" size="large" disabled={submitting} fullWidth>
        {submitting ? 'Enviando…' : 'Enviar enlace'}
      </Button>

      <Typography variant="body2" sx={{ textAlign: 'center' }}>
        <TextLink href={routes.login}>Volver a ingresar</TextLink>
      </Typography>
    </Stack>
  );
}
