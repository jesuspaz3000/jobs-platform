'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import type { MyProfileResponse, PortfolioItemResponse } from '@jobs/contracts';
import { profileApi } from '../api/profile.api';
import { useStepSave } from '../hooks/useStepSave';

type Props = {
  /** Trabajo a borrar; null = cerrado. */
  work: PortfolioItemResponse | null;
  onClose: () => void;
  onDeleted: (p: MyProfileResponse) => void;
};

/** Confirmación antes de borrar un trabajo y sus fotos. */
export default function DeleteWorkDialog({ work, onClose, onDeleted }: Props) {
  const remove = useStepSave((p) => {
    onDeleted(p);
    onClose();
  });

  return (
    <Dialog open={!!work} onClose={remove.saving ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>¿Borrar este trabajo?</DialogTitle>
      <DialogContent>
        <DialogContentText>“{work?.title}” y sus fotos dejarán de verse en tu perfil.</DialogContentText>
        {remove.error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {remove.error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={onClose} disabled={remove.saving} autoFocus>
          Cancelar
        </Button>
        <Button
          variant="contained"
          color="error"
          disabled={remove.saving}
          onClick={() => work && void remove.save(() => profileApi.deleteWork(work.id))}
        >
          {remove.saving ? 'Borrando…' : 'Borrar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
