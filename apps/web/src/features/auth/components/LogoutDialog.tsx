'use client';

import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import LogoutIcon from '@mui/icons-material/Logout';
import { useLogout } from '../hooks/useLogout';

/** Confirmación antes de cerrar la sesión (panel admin, menú del avatar y menú móvil). */
export default function LogoutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { logout, loggingOut } = useLogout();

  return (
    <Dialog
      open={open}
      onClose={loggingOut ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      aria-labelledby="logout-dialog-title"
    >
      <DialogTitle id="logout-dialog-title">¿Cerrar sesión?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Tendrás que ingresar otra vez con tu celular o correo y tu contraseña.
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        {/* autoFocus en "Cancelar": un Enter accidental no cierra la sesión. */}
        <Button color="inherit" onClick={onClose} disabled={loggingOut} autoFocus>
          Cancelar
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={() => void logout()}
          disabled={loggingOut}
          startIcon={loggingOut ? <CircularProgress size={18} color="inherit" /> : <LogoutIcon />}
        >
          {loggingOut ? 'Saliendo…' : 'Cerrar sesión'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
