// Notificaciones dentro de la cuenta (la campana de la barra superior y /account/notifications).
//  - NEW_INTERESTS: al autor de un aviso "Se necesita", cuando alguien marca "Me interesa". Se agrupan por aviso
//    mientras no las lea ("3 personas nuevas"); por correo va una sola hasta que revise la lista.
//  - POST_FILLED: a los interesados que el autor no contactó, cuando marca el aviso como cubierto.
//    Mientras el aviso está abierto no se les avisa nada.

export const NOTIFICATION_TYPES = {
  NEW_INTERESTS: 'Nuevos interesados',
  POST_FILLED: 'Trabajo cubierto',
} as const;
export type NotificationType = keyof typeof NOTIFICATION_TYPES;

/** Cuántas se muestran (las más recientes). */
export const NOTIFICATIONS_LIMIT = 30;

export type NotificationResponse = {
  id: number;
  type: NotificationType;
  /** NULL si el aviso se borró. */
  post: { id: number; title: string } | null;
  /** NEW_INTERESTS: cuántas personas nuevas. */
  count: number;
  read: boolean;
  /** Última vez que cambió (un interesado más la vuelve a subir). */
  updatedAt: string;
};

export type NotificationListResponse = { items: NotificationResponse[]; unread: number };
export type NotificationUnreadResponse = { unread: number };
