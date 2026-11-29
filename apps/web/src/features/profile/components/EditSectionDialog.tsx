'use client';

import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';
import useMediaQuery from '@mui/material/useMediaQuery';
import type { Theme } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';

type Props = {
  open: boolean;
  onClose: () => void;
  /** Título accesible (el formulario muestra su propio encabezado). */
  label: string;
  maxWidth?: 'sm' | 'md';
  children: React.ReactNode;
};

/**
 * Diálogo para editar una parte del perfil desde el perfil público, con el mismo formulario del
 * asistente. En el celular ocupa toda la pantalla. Se desmonta al cerrar: al abrir de nuevo,
 * el formulario parte de lo último guardado.
 */
export default function EditSectionDialog({ open, onClose, label, maxWidth = 'sm', children }: Props) {
  const fullScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'));
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth={maxWidth} fullScreen={fullScreen} aria-label={label}>
      <IconButton aria-label="Cerrar" onClick={onClose} sx={{ position: 'absolute', right: 12, top: 12, zIndex: 1 }}>
        <CloseIcon />
      </IconButton>
      <DialogContent sx={{ pt: 3, pr: { xs: 7, sm: 8 } }}>{open && children}</DialogContent>
    </Dialog>
  );
}
