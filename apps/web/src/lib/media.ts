// La API devuelve las fotos como rutas propias (`/media/{id}`); en la web se piden por el
// rewrite `/api` (mismo origen, ver next.config.ts).
export function mediaSrc(url: string): string;
export function mediaSrc(url: string | null | undefined): string | undefined;
export function mediaSrc(url: string | null | undefined) {
  if (!url) return undefined;
  return url.startsWith('/media/') ? `/api${url}` : url;
}
