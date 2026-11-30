'use client';

import { useState } from 'react';
import Button, { type ButtonProps } from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import ShareIcon from '@mui/icons-material/Share';

type Props = {
  title: string;
  text: string;
  path: string;
  /** Texto del botón ("Compartir perfil", "Compartir aviso"). */
  label?: string;
} & Pick<ButtonProps, 'variant' | 'color' | 'fullWidth' | 'size'>;

/**
 * Compartir un link (perfil, aviso). En el celular abre el menú nativo (WhatsApp, Facebook...);
 * en la computadora copia el link.
 */
export default function ShareButton({ title, text, path, label = 'Compartir', ...buttonProps }: Props) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = new URL(path, window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        // Canceló el menú: no hacer nada. Otro error: se copia el link.
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
  };

  return (
    <>
      <Button startIcon={<ShareIcon />} onClick={() => void share()} {...buttonProps}>
        {label}
      </Button>
      <Snackbar
        open={copied}
        autoHideDuration={2500}
        onClose={() => setCopied(false)}
        message="Link copiado: pégalo en WhatsApp o Facebook"
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </>
  );
}
