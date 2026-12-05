import type { NotificationListResponse, NotificationUnreadResponse } from '@jobs/contracts';
import { http } from '@/lib/http';

// Notificaciones desde el navegador: el número de la campana y marcarlas como leídas.
export const notificationsApi = {
  list: () => http.get<NotificationListResponse>('/me/notifications'),
  unread: () => http.get<NotificationUnreadResponse>('/me/notifications/unread'),
  markAllRead: () => http.post<void>('/me/notifications/read'),
};

/** Evento de ventana: algo cambió (se leyeron, se revisaron interesados) y la campana vuelve a contar. */
export const NOTIFICATIONS_CHANGED = 'chambapro:notifications-changed';
export const notifyNotificationsChanged = () => window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
