import type { MediaResponse } from '@jobs/contracts';
import { http } from '@/lib/http';
import { compressImage } from './compress-image';

/** Comprime la foto en el navegador (más liviana, sin datos GPS) y la sube. Sirve para perfil, trabajos y avisos. */
export async function uploadPhoto(file: File): Promise<MediaResponse> {
  const blob = await compressImage(file);
  const form = new FormData();
  form.append('file', blob, 'foto.jpg');
  return http.upload<MediaResponse>('/media', form);
}
