'use client';

import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import type { AdminUserRow } from '@jobs/contracts';
import { ApiError } from '@/lib/http';
import { adminUsersApi } from '../api/users.api';
import { phoneLabel } from '../lib/format';

type Props = {
  user: Pick<AdminUserRow, 'id' | 'firstName' | 'lastName' | 'phone'>;
  /** Cuenta recién registrada: ya trae su enlace para crear la contraseña. */
  welcomeUrl?: string;
  onClose: () => void;
};

/** Genera el enlace y lo envía al WhatsApp REGISTRADO: así solo lo recibe el dueño de la cuenta. */
export default function PasswordLinkDialog({ user, welcomeUrl, onClose }: Props) {
  const [url, setUrl] = useState<string | null>(welcomeUrl ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      setUrl((await adminUsersApi.passwordLink(user.id)).url);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo generar el enlace.');
    } finally {
      setLoading(false);
    }
  };

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setError('No se pudo copiar: selecciona el enlace y cópialo.');
    }
  };

  const purpose = welcomeUrl
    ? 'Ya tienes tu cuenta en ChambaPro. Crea tu contraseña con este enlace'
    : 'Con este enlace puedes cambiar tu contraseña de ChambaPro';
  const text = `Hola, ${user.firstName}. ${purpose} (vence en 2 horas y sirve una sola vez): ${url}`;

  return (
    <Dialog open onClose={loading ? undefined : onClose} maxWidth="sm" fullWidth aria-labelledby="password-link-title">
      <DialogTitle id="password-link-title">
        {welcomeUrl ? 'Cuenta creada: envía el enlace a' : 'Enlace de contraseña para'} {user.firstName} {user.lastName}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          {url ? (
            <>
              <Alert severity="warning">
                Envíalo solo al celular registrado ({phoneLabel(user.phone)}). Quien abra este enlace puede entrar a la cuenta.
              </Alert>
              <TextField
                label="Enlace"
                value={url}
                size="small"
                helperText="Vence en 2 horas, sirve una sola vez y no se vuelve a mostrar."
                slotProps={{ htmlInput: { readOnly: true, onFocus: (e: React.FocusEvent<HTMLInputElement>) => e.target.select() } }}
              />
            </>
          ) : (
            <DialogContentText>
              Se crea un enlace para que ponga una contraseña nueva y se lo envías por WhatsApp al {phoneLabel(user.phone)}. Los enlaces
              anteriores dejan de servir.
            </DialogContentText>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, flexWrap: 'wrap', gap: 1 }}>
        <Button color="inherit" onClick={onClose} disabled={loading}>
          {url ? 'Cerrar' : 'Cancelar'}
        </Button>
        {url ? (
          <>
            <Button color="inherit" startIcon={<ContentCopyIcon />} onClick={() => void copy()}>
              {copied ? 'Copiado' : 'Copiar'}
            </Button>
            <Button
              component="a"
              href={`https://wa.me/${user.phone.replace('+', '')}?text=${encodeURIComponent(text)}`}
              target="_blank"
              rel="noopener noreferrer"
              variant="contained"
              startIcon={<WhatsAppIcon />}
            >
              Enviar por WhatsApp
            </Button>
          </>
        ) : (
          <Button variant="contained" onClick={() => void generate()} disabled={loading}>
            {loading ? 'Generando…' : 'Generar enlace'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
