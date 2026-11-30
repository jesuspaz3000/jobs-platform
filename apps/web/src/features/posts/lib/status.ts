import type { AlertColor } from '@mui/material/Alert';
import type { PostResponse } from '@jobs/contracts';
import { expiryLabel } from './format';

/** Qué le pasa al aviso, contado a su autor (página del aviso y panel del listado). */
export function ownerStatus(post: PostResponse): { severity: AlertColor; text: string } {
  if (post.status === 'HIDDEN') return { severity: 'error', text: 'Fue dado de baja por moderación: no se muestra a nadie.' };
  if (post.status === 'CLOSED') return { severity: 'info', text: 'Lo marcaste como cubierto: ya no aparece en el listado.' };
  if (post.status === 'PAUSED') return { severity: 'warning', text: 'Está pausado: no aparece en el listado hasta que lo reactives.' };
  if (post.isExpired) return { severity: 'warning', text: 'Venció: renuévalo desde “Mis avisos” para que vuelva a aparecer.' };
  return { severity: 'success', text: `Está publicado y lo ve todo el mundo. ${expiryLabel(post.expiresAt)}.` };
}
