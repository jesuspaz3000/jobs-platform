import { z } from 'zod';

// Imágenes subidas por los usuarios (foto de perfil, fotos de sus trabajos y, luego, de avisos).
// La web las comprime en el navegador antes de subirlas (muchos usan datos móviles); la API
// verifica el tipo real por los bytes.

/** Límite por archivo (ya comprimido en el navegador suele pesar < 1 MB). */
export const MEDIA_MAX_BYTES = 10 * 1024 * 1024;
export const MEDIA_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** Id público (UUID) de una imagen: es lo que viaja en las URLs, no el id interno. */
export const mediaIdSchema = z.uuid('Imagen inválida');

export type MediaResponse = {
  id: string;
  /** Ruta en la API (`/media/{id}`). En la web va detrás del rewrite `/api`. */
  url: string;
  width: number | null;
  height: number | null;
};

export const mediaPath = (id: string) => `/media/${id}`;
