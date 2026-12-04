'use client';

import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { type AdminCreateUserResponse, adminCreateUserSchema } from '@jobs/contracts';
import { useZodForm } from '@/hooks/useZodForm';
import { adminUsersApi } from '../api/users.api';

type Props = { onClose: () => void; onCreated: (created: AdminCreateUserResponse) => void };

/** Registro asistido: sin contraseña; la persona la crea con el enlace que se le envía por WhatsApp. */
export default function CreateUserDialog({ onClose, onCreated }: Props) {
  const [consent, setConsent] = useState(false);
  const { values, setField, fieldErrors, formError, submitting, handleSubmit } = useZodForm(
    adminCreateUserSchema,
    { firstName: '', lastName: '', phone: '' },
    async (input) => onCreated(await adminUsersApi.create(input)),
  );

  return (
    <Dialog open onClose={submitting ? undefined : onClose} maxWidth="xs" fullWidth aria-labelledby="create-user-title">
      <form noValidate onSubmit={handleSubmit}>
        <DialogTitle id="create-user-title">Registrar usuario</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5}>
            <DialogContentText>
              Para ayudar a quien no puede registrarse solo. Después le envías un enlace por WhatsApp y crea su propia contraseña.
            </DialogContentText>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              label="Nombres"
              name="firstName"
              autoComplete="off"
              autoFocus
              value={values.firstName}
              onChange={setField('firstName')}
              error={!!fieldErrors.firstName}
              helperText={fieldErrors.firstName}
            />
            <TextField
              label="Apellidos"
              name="lastName"
              autoComplete="off"
              value={values.lastName}
              onChange={setField('lastName')}
              error={!!fieldErrors.lastName}
              helperText={fieldErrors.lastName}
            />
            <TextField
              label="Celular (WhatsApp)"
              name="phone"
              type="tel"
              autoComplete="off"
              value={values.phone}
              onChange={setField('phone')}
              error={!!fieldErrors.phone}
              helperText={fieldErrors.phone ?? 'Revísalo bien: quien reciba el enlace podrá entrar a la cuenta.'}
              slotProps={{
                htmlInput: { inputMode: 'tel', maxLength: 16 },
                input: { startAdornment: <InputAdornment position="start">+51</InputAdornment> },
              }}
            />
            <FormControlLabel
              control={<Checkbox checked={consent} onChange={(e) => setConsent(e.target.checked)} />}
              label="La persona me dio permiso para registrar sus datos"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={submitting || !consent}>
            {submitting ? 'Registrando…' : 'Registrar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
