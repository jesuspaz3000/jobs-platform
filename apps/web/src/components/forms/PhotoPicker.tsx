'use client';

import { useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import AddAPhotoIcon from '@mui/icons-material/AddAPhoto';
import CloseIcon from '@mui/icons-material/Close';
import type { MediaResponse } from '@jobs/contracts';
import { UnsupportedImageError } from '@/lib/images/compress-image';
import { uploadPhoto } from '@/lib/images/upload-photo';
import { ApiError } from '@/lib/http';
import { mediaSrc } from '@/lib/media';
import PhotoInput from './PhotoInput';

type Props = {
  images: MediaResponse[];
  onChange: (update: (prev: MediaResponse[]) => MediaResponse[]) => void;
  max: number;
  /** Avisa cuántas fotos se están subiendo (para deshabilitar "Guardar" mientras tanto). */
  onUploadingChange?: (count: number) => void;
  error?: string;
  /** Columnas de la grilla (3 en un diálogo, más en una página ancha). */
  columns?: { xs: number; sm?: number };
};

const message = (error: unknown) =>
  error instanceof ApiError || error instanceof UnsupportedImageError ? error.message : 'No se pudo subir la foto. Inténtalo de nuevo.';

/**
 * Fotos de un trabajo o aviso: se comprimen y suben al elegirlas (de a una, en orden); la primera
 * es la portada y cada una se puede quitar. Si una falla, sigue con las demás.
 */
export default function PhotoPicker({ images, onChange, max, onUploadingChange, error, columns = { xs: 3 } }: Props) {
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const room = max - images.length - uploading;

  // La cuenta vive en un ref (se actualiza solo en eventos) y se avisa al formulario FUERA de setState:
  // llamar al padre dentro de un updater actualiza otro componente durante el render (error de React).
  const uploadingRef = useRef(0);
  const changeUploading = (delta: number) => {
    uploadingRef.current += delta;
    setUploading(uploadingRef.current);
    onUploadingChange?.(uploadingRef.current);
  };

  const handlePhotos = async (files: File[]) => {
    const batch = files.slice(0, Math.max(0, room));
    setUploadError(files.length > batch.length ? `Máximo ${max} fotos.` : null);
    changeUploading(batch.length);
    for (const file of batch) {
      try {
        const media = await uploadPhoto(file);
        onChange((prev) => (prev.some((m) => m.id === media.id) ? prev : [...prev, media]));
      } catch (err) {
        setUploadError(message(err));
      } finally {
        changeUploading(-1);
      }
    }
  };

  const shown = error || uploadError;

  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gap: 1,
          gridTemplateColumns: { xs: `repeat(${columns.xs}, 1fr)`, sm: `repeat(${columns.sm ?? columns.xs}, 1fr)` },
        }}
      >
        {images.map((img, index) => (
          <Box key={img.id} sx={{ position: 'relative', aspectRatio: '1', borderRadius: 1.5, overflow: 'hidden', bgcolor: 'action.hover' }}>
            <Box component="img" src={mediaSrc(img.url)} alt={`Foto ${index + 1}`} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            {index === 0 && <Chip label="Portada" size="small" color="primary" sx={{ position: 'absolute', left: 6, bottom: 6 }} />}
            <IconButton
              aria-label={`Quitar foto ${index + 1}`}
              size="small"
              onClick={() => onChange((prev) => prev.filter((m) => m.id !== img.id))}
              sx={{
                position: 'absolute',
                top: 4,
                right: 4,
                bgcolor: 'rgba(0,0,0,0.6)',
                color: 'common.white',
                '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' },
              }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>
        ))}
        {Array.from({ length: uploading }, (_, i) => (
          <Box key={`up-${i}`} sx={{ aspectRatio: '1', borderRadius: 1.5, display: 'grid', placeItems: 'center', bgcolor: 'action.hover' }}>
            <CircularProgress size={28} aria-label="Subiendo foto" />
          </Box>
        ))}
        {room > 0 && (
          <ButtonBase
            component="label"
            sx={{
              aspectRatio: '1',
              borderRadius: 1.5,
              border: 2,
              borderStyle: 'dashed',
              borderColor: error ? 'error.main' : 'divider',
              flexDirection: 'column',
              gap: 0.5,
              color: 'text.secondary',
              '&:hover': { borderColor: 'primary.main', color: 'text.primary' },
            }}
          >
            <AddAPhotoIcon />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {images.length ? 'Más fotos' : 'Subir fotos'}
            </Typography>
            <PhotoInput multiple onPick={(files) => void handlePhotos(files)} />
          </ButtonBase>
        )}
      </Box>
      {shown && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {shown}
        </Alert>
      )}
    </>
  );
}
