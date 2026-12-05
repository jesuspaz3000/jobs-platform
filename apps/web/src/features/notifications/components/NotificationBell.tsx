'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Badge from '@mui/material/Badge';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import NotificationsIcon from '@mui/icons-material/Notifications';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';
import { NOTIFICATIONS_CHANGED, notificationsApi } from '../api/notifications.api';

/** Campana de la barra superior (con sesión): cuenta las notificaciones sin leer. */
export default function NotificationBell() {
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);

  // Vuelve a contar al cambiar de página y cuando otra parte de la web avisa que cambió algo.
  useEffect(() => {
    let alive = true;
    const load = () => {
      notificationsApi
        .unread()
        .then((r) => alive && setUnread(r.unread))
        .catch(() => undefined);
    };
    load();
    window.addEventListener(NOTIFICATIONS_CHANGED, load);
    return () => {
      alive = false;
      window.removeEventListener(NOTIFICATIONS_CHANGED, load);
    };
  }, [pathname]);

  const label = unread > 0 ? `Notificaciones: ${unread} sin leer` : 'Notificaciones';
  return (
    <Tooltip title={label}>
      <IconButton component={Link} href={routes.notifications} aria-label={label}>
        <Badge badgeContent={unread} color="error" max={99}>
          {unread > 0 ? <NotificationsIcon /> : <NotificationsNoneIcon />}
        </Badge>
      </IconButton>
    </Tooltip>
  );
}
