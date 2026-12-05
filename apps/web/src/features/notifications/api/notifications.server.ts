import 'server-only';

import type { NotificationListResponse } from '@jobs/contracts';
import { ApiError } from '@/lib/http';
import { getServerHttp } from '@/lib/http/server';

/** Mis notificaciones. null = sin sesión. */
export async function getMyNotifications(): Promise<NotificationListResponse | null> {
  const http = await getServerHttp();
  try {
    return await http.get<NotificationListResponse>('/me/notifications');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}
