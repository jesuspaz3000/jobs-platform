'use client';

import { useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { PASSWORD_MIN_LENGTH, registerSchema } from '@jobs/contracts';
import TextLink from '@/components/ui/TextLink';
import { routes } from '@/config/routes';
import { useZodForm } from '@/hooks/useZodForm';
import { authApi } from '../api/auth.api';
import { afterLoginPath, afterRegisterPath, withNext } from '../redirect';
import { useAuthStore } from '../store';
import PasswordField from './PasswordField';

// Registro corto: solo lo indispensable. Oficios, distrito y fotos de trabajos se completan
// después en "Mi cuenta" (perfil guiado), para no espantar a quien recién llega.
export default function RegisterForm() {
  const router = useRouter();
  const next = useSearchParams().get('next');
  const { status, user, setUser } = useAuthStore();
  // true tras registrarse aquí: el destino es "completar perfil", no el de "ya tenía sesión".
  const justRegistered = useRef(false);

  useEffect(() => {
    if (status === 'authenticated' && user && !justRegistered.current) router.replace(afterLoginPath(user, next));
  }, [status, user, next, router]);

  const { values, setField, fieldErrors, formError, submitting, handleSubmit } = useZodForm(
    registerSchema,
    { firstName: '', lastName: '', phone: '', email: '', password: '' },
    async (input) => {
      const me = await authApi.register(input);
      justRegistered.current = true;
      setUser(me.user);
      router.replace(afterRegisterPath(next));
      router.refresh();
    },
  );

  return (
    <Stack component="form" noValidate onSubmit={handleSubmit} spacing={2.5}>
      <div>
        <Typography variant="h4" component="h1">
          Crear cuenta
        </Typography>
        <Typography sx={{ mt: 0.5, color: 'text.secondary' }}>
          Gratis. Para publicar avisos, postular y que te contacten.
        </Typography>
      </div>

      {formError && <Alert severity="error">{formError}</Alert>}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField
          label="Nombres"
          name="firstName"
          autoComplete="given-name"
          autoFocus
          value={values.firstName}
          onChange={setField('firstName')}
          error={!!fieldErrors.firstName}
          helperText={fieldErrors.firstName}
        />
        <TextField
          label="Apellidos"
          name="lastName"
          autoComplete="family-name"
          value={values.lastName}
          onChange={setField('lastName')}
          error={!!fieldErrors.lastName}
          helperText={fieldErrors.lastName}
        />
      </Stack>

      <TextField
        label="Celular (WhatsApp)"
        name="phone"
        type="tel"
        autoComplete="tel-national"
        value={values.phone}
        onChange={setField('phone')}
        error={!!fieldErrors.phone}
        helperText={fieldErrors.phone ?? 'Con este número ingresas y te contactan por WhatsApp.'}
        slotProps={{
          htmlInput: { inputMode: 'tel', maxLength: 16 },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <WhatsAppIcon sx={{ color: '#25D366', mr: 0.5 }} fontSize="small" />
                +51
              </InputAdornment>
            ),
          },
        }}
      />
      <TextField
        label="Correo (opcional)"
        name="email"
        type="email"
        autoComplete="email"
        value={values.email}
        onChange={setField('email')}
        error={!!fieldErrors.email}
        helperText={fieldErrors.email ?? 'Si no tienes correo, déjalo vacío.'}
      />
      <PasswordField
        label="Contraseña"
        name="password"
        autoComplete="new-password"
        value={values.password}
        onChange={setField('password')}
        error={!!fieldErrors.password}
        helperText={fieldErrors.password ?? `Mínimo ${PASSWORD_MIN_LENGTH} caracteres.`}
      />

      <Button type="submit" variant="contained" size="large" disabled={submitting} fullWidth>
        {submitting ? 'Creando tu cuenta…' : 'Crear cuenta gratis'}
      </Button>

      <Typography variant="body2" sx={{ textAlign: 'center' }}>
        ¿Ya tienes cuenta? <TextLink href={withNext(routes.login, next)}>Ingresa aquí</TextLink>
      </Typography>
    </Stack>
  );
}
