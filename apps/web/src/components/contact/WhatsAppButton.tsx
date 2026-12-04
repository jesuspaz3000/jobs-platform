'use client';

import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import type { ContactResponse } from '@jobs/contracts';
import { useAuthStore } from '@/features/auth';
import { ApiError } from '@/lib/http';
import LoginToContact from './LoginToContact';

const WHATSAPP_GREEN = '#25D366';

type Props = {
  /** Pide el número a la API (no viene con la página). */
  request: () => Promise<ContactResponse>;
  /** Mensaje ya escrito. */
  text: string;
  /** Página a la que vuelve después de ingresar. */
  next: string;
};

/** Abre WhatsApp con el mensaje escrito. Sin sesión, invita a ingresar. */
export default function WhatsAppButton({ request, text, next }: Props) {
  const status = useAuthStore((s) => s.status);
  const clear = useAuthStore((s) => s.clear);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status !== 'authenticated') return <LoginToContact next={next} />;

  const open = async () => {
    setLoading(true);
    setError(null);
    // La pestaña se abre en el mismo toque: después de esperar a la API el navegador la bloquearía.
    const tab = window.open('', '_blank');
    if (tab) tab.opener = null;
    try {
      const { whatsappPhone } = await request();
      const url = `https://wa.me/${whatsappPhone.replace('+', '')}?text=${encodeURIComponent(text)}`;
      if (tab) tab.location.replace(url);
      else window.location.assign(url);
    } catch (err) {
      tab?.close();
      // La sesión venció: vuelve a pedir que ingrese.
      if (err instanceof ApiError && err.status === 401) clear();
      else setError(err instanceof ApiError ? err.message : 'No se pudo abrir WhatsApp. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack spacing={1} sx={{ flexGrow: 1 }}>
      <Button
        size="large"
        variant="contained"
        startIcon={<WhatsAppIcon />}
        onClick={() => void open()}
        disabled={loading}
        sx={{ bgcolor: WHATSAPP_GREEN, color: '#08260f', '&:hover': { bgcolor: '#1ebe5a' } }}
      >
        {loading ? 'Abriendo…' : 'Escribir por WhatsApp'}
      </Button>
      {error && <Alert severity="error">{error}</Alert>}
    </Stack>
  );
}
