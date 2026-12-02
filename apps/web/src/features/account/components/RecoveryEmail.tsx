'use client';

import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { changeEmailSchema, type SessionUser } from '@jobs/contracts';
import { authApi, PasswordField, useAuthStore } from '@/features/auth';
import { useZodForm } from '@/hooks/useZodForm';

/** Correo de la cuenta: sin él no se puede recuperar la contraseña. */
export default function RecoveryEmail({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);
  const action = user.email ? 'Cambiar' : 'Agregar correo';

  return (
    <>
      <Alert
        severity={user.email ? 'info' : 'warning'}
        sx={{ mt: 3, alignItems: 'center', '& .MuiAlert-action': { pt: 0 } }}
        action={
          <Button color="inherit" size="small" onClick={() => setOpen(true)}>
            {action}
          </Button>
        }
      >
        {user.email
          ? `Tu correo para recuperar la cuenta: ${user.email}`
          : 'Agrega un correo: si olvidas tu contraseña, ahí te enviamos el enlace para cambiarla.'}
      </Alert>
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth aria-labelledby="recovery-email-title">
        <EmailForm user={user} onClose={() => setOpen(false)} />
      </Dialog>
    </>
  );
}

// Se monta al abrir el diálogo: siempre arranca limpio.
function EmailForm({ user, onClose }: { user: SessionUser; onClose: () => void }) {
  const setUser = useAuthStore((s) => s.setUser);
  const { values, setField, fieldErrors, formError, submitting, handleSubmit } = useZodForm(
    changeEmailSchema,
    { email: user.email ?? '', currentPassword: '' },
    async (input) => {
      const me = await authApi.changeEmail(input);
      setUser(me.user);
      onClose();
    },
  );

  return (
    <form noValidate onSubmit={handleSubmit}>
      <DialogTitle id="recovery-email-title">{user.email ? 'Cambiar correo' : 'Agregar correo'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          {formError && <Alert severity="error">{formError}</Alert>}
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Escríbelo con cuidado: quien tenga ese correo puede cambiar tu contraseña.
          </Typography>
          <TextField
            label="Correo"
            name="email"
            type="email"
            autoComplete="email"
            autoFocus
            value={values.email}
            onChange={setField('email')}
            error={!!fieldErrors.email}
            helperText={fieldErrors.email}
          />
          <PasswordField
            label="Tu contraseña actual"
            name="currentPassword"
            autoComplete="current-password"
            value={values.currentPassword}
            onChange={setField('currentPassword')}
            error={!!fieldErrors.currentPassword}
            helperText={fieldErrors.currentPassword ?? 'Para confirmar que eres tú.'}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={onClose} disabled={submitting}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" disabled={submitting}>
          {submitting ? 'Guardando…' : 'Guardar'}
        </Button>
      </DialogActions>
    </form>
  );
}
