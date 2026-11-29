// Comprime las fotos en el navegador antes de subirlas. Muchos maestros usan datos móviles y las
// fotos del celular pesan 3-8 MB: así suben ~300 KB. Al volver a dibujar la imagen además se
// descarta el EXIF, que suele traer la ubicación GPS exacta de donde se tomó la foto.

/** Lado mayor de la foto guardada (suficiente para verla a pantalla completa en un celular). */
export const MAX_SIDE = 1600;
const QUALITY = 0.82;

/** Tamaño final manteniendo la proporción, sin agrandar fotos chicas. */
export function fitWithin(width: number, height: number, max = MAX_SIDE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export class UnsupportedImageError extends Error {
  constructor() {
    super('No pudimos abrir esa foto. Usa una foto JPG o PNG (en iPhone: Ajustes > Cámara > Formatos > Más compatible).');
  }
}

export async function compressImage(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    // imageOrientation: respeta la rotación de la cámara (fotos "echadas").
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new UnsupportedImageError();
  }
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new UnsupportedImageError();
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY));
  if (!blob) throw new UnsupportedImageError();
  return blob;
}
