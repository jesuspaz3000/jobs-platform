'use client';

import { useLayoutEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import type { PostResponse } from '@jobs/contracts';
import LoginToContact from '@/components/contact/LoginToContact';
import { routes } from '@/config/routes';
import { useAuthStore } from '@/features/auth';
import { ApiError } from '@/lib/http';
import { postsApi } from '../api/posts.api';

type Props = {
  post: PostResponse;
  /** Avisa el cambio a quien guarda una copia del aviso (panel del listado). */
  onChange?: (interested: boolean) => void;
};

/** "Me interesa": comparte el celular de quien mira; el del autor no se muestra. */
export default function InterestButton({ post, onChange }: Props) {
  const { status, user, clear } = useAuthStore();
  const [interested, setInterested] = useState(post.myInterest);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Next conserva la página oculta al navegar: al volver no debe quedar el diálogo abierto.
  useLayoutEffect(() => () => setOpen(false), []);

  if (status !== 'authenticated' || !user) return <LoginToContact next={routes.post(post.id)} />;

  const save = async (next: boolean) => {
    setSaving(true);
    setError(null);
    try {
      if (next) await postsApi.addInterest(post.id, { message: message.trim() || null });
      else await postsApi.withdrawInterest(post.id);
      setInterested(next);
      onChange?.(next);
      setOpen(false);
      setMessage('');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) clear();
      else setError(err instanceof ApiError ? err.message : 'No se pudo guardar. Inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  if (interested) {
    return (
      <Stack spacing={1} sx={{ flexGrow: 1 }}>
        <Alert
          severity="success"
          sx={{ alignItems: 'center', '& .MuiAlert-action': { pt: 0 } }}
          action={
            <Button size="small" color="inherit" disabled={saving} onClick={() => void save(false)}>
              Retirar
            </Button>
          }
        >
          Enviaste tus datos. Si te elige, te escribirá; si el trabajo se cubre, te avisamos.
        </Alert>
        {error && <Alert severity="error">{error}</Alert>}
      </Stack>
    );
  }

  return (
    <Stack spacing={0.75} sx={{ flexGrow: 1 }}>
      <Button size="large" variant="contained" startIcon={<ThumbUpIcon />} onClick={() => setOpen(true)}>
        Me interesa
      </Button>
      <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center' }}>
        {post.author.firstName} no muestra su número: deja tus datos y te escribe si le convences.
      </Typography>

      <Dialog open={open} onClose={saving ? undefined : () => setOpen(false)} maxWidth="xs" fullWidth aria-labelledby="interest-title">
        <DialogTitle id="interest-title">Me interesa este aviso</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5}>
            {error && <Alert severity="error">{error}</Alert>}
            <DialogContentText>
              {post.author.firstName} verá tu nombre, tu perfil y tu celular (
              {user.phone.replace(/^\+51(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3')}).
            </DialogContentText>
            <TextField
              label="Mensaje (opcional)"
              placeholder="Ej.: Tengo 5 años de experiencia y puedo empezar el lunes."
              multiline
              minRows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              helperText={`${message.length}/300`}
              slotProps={{ htmlInput: { maxLength: 300 } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={() => setOpen(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button variant="contained" onClick={() => void save(true)} disabled={saving}>
            {saving ? 'Enviando…' : 'Enviar mis datos'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
