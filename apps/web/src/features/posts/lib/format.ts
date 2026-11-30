import { APP_NAME } from '@/config/site';
import { POST_DURATIONS, type PostDuration, type PostSummary } from '@jobs/contracts';

const DAY_MS = 24 * 60 * 60 * 1000;
const LIMA = 'America/Lima';

/** Fecha del día en Lima (YYYY-MM-DD): igual en el servidor (UTC) y en el navegador. */
export const limaDay = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: LIMA });

/** Días calendario (en Lima) entre dos fechas. */
const daysBetween = (from: Date, to: Date) => Math.round((Date.parse(limaDay(to)) - Date.parse(limaDay(from))) / DAY_MS);

/** "Hoy", "Ayer", "Hace 3 días", "12 nov.". */
export function publishedLabel(iso: string, now = new Date()): string {
  const days = daysBetween(new Date(iso), now);
  if (days <= 0) return 'Hoy';
  if (days === 1) return 'Ayer';
  if (days < 7) return `Hace ${days} días`;
  return new Date(iso).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', timeZone: LIMA });
}

/** "Empieza hoy", "Empieza el lun. 3 de dic.", o null si no indicó fecha. */
export function startLabel(startDate: string | null, now = new Date()): string | null {
  if (!startDate) return null;
  const today = limaDay(now);
  if (startDate <= today) return 'Empieza ya';
  // startDate es un día sin hora: se arma al mediodía UTC para que no cambie de día al formatear.
  const date = new Date(`${startDate}T12:00:00Z`);
  return `Empieza el ${date.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}`;
}

/** "Vence en 12 días", "Vence hoy", "Venció". */
export function expiryLabel(expiresAt: string, now = new Date()): string {
  const days = daysBetween(now, new Date(expiresAt));
  if (new Date(expiresAt) <= now) return 'Venció';
  if (days <= 0) return 'Vence hoy';
  if (days === 1) return 'Vence mañana';
  return `Vence en ${days} días`;
}

export const durationLabel = (duration: PostDuration | null) => (duration ? POST_DURATIONS[duration] : null);

/** "Camaná, Camaná" -> "Camaná" (distrito capital con el mismo nombre que la provincia). */
export const placeLabel = (post: Pick<PostSummary, 'districtName' | 'provinceName'>) =>
  post.districtName === post.provinceName ? post.districtName : `${post.districtName}, ${post.provinceName}`;

/** Link de WhatsApp con un mensaje ya escrito que menciona el aviso. */
export function postWhatsappLink(phone: string, title: string): string {
  const text = `Hola, vi tu aviso “${title}” en ${APP_NAME} y quisiera más información.`;
  return `https://wa.me/${phone.replace('+', '')}?text=${encodeURIComponent(text)}`;
}
