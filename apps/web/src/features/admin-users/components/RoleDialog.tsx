'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { adminUserRoleSchema, type AdminUserRow, USER_ROLES, type UserRole } from '@jobs/contracts';
import { PasswordField } from '@/features/auth';
import { useZodForm } from '@/hooks/useZodForm';
import { adminUsersApi } from '../api/users.api';

const ROLE_HELP: Record<UserRole, string> = {
  USER: 'Sin acceso al panel.',
  MODERATOR: 'Entra al panel: modera avisos, ve a los usuarios y suspende cuentas normales.',
  ADMIN: 'Puede todo: también registrar usuarios, cambiar roles y generar enlaces de contraseña.',
};

type Props = { user: AdminUserRow; onClose: () => void; onSaved: () => void };

export default function RoleDialog({ user, onClose, onSaved }: Props) {
  const { values, setField, fieldErrors, formError, submitting, handleSubmit } = useZodForm(
    adminUserRoleSchema,
    { role: user.role as UserRole, currentPassword: '' },
    async (input) => {
      await adminUsersApi.setRole(user.id, input);
      onSaved();
    },
  );

  return (
    <Dialog open onClose={submitting ? undefined : onClose} maxWidth="xs" fullWidth aria-labelledby="role-title">
      <form noValidate onSubmit={handleSubmit}>
        <DialogTitle id="role-title">
          Rol de {user.firstName} {user.lastName}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              select
              label="Rol"
              name="role"
              value={values.role}
              onChange={setField('role')}
              error={!!fieldErrors.role}
              helperText={fieldErrors.role ?? ROLE_HELP[values.role]}
            >
              {Object.entries(USER_ROLES).map(([key, label]) => (
                <MenuItem key={key} value={key} disabled={user.status !== 'ACTIVE' && key !== 'USER'}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
            <PasswordField
              label="Tu contraseña"
              name="currentPassword"
              autoComplete="current-password"
              value={values.currentPassword}
              onChange={setField('currentPassword')}
              error={!!fieldErrors.currentPassword}
              helperText={fieldErrors.currentPassword ?? 'Para confirmar que eres tú. Se cerrarán las sesiones de esta persona.'}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={submitting || values.role === user.role}>
            {submitting ? 'Guardando…' : 'Cambiar rol'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
