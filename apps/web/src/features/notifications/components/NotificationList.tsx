'use client';

import { useEffect, useState } from 'react';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import type { NotificationListResponse, NotificationResponse } from '@jobs/contracts';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';
import { publishedLabel } from '@/features/posts/lib/format';
import { notificationsApi, notifyNotificationsChanged } from '../api/notifications.api';

/** Qué dice cada notificación y a dónde lleva. */
function describe(n: NotificationResponse) {
  const title = n.post ? `“${n.post.title}”` : 'un aviso que ya no existe';
  if (n.type === 'NEW_INTERESTS') {
    return {
      icon: <HowToRegIcon />,
      text: `${n.count === 1 ? 'Una persona nueva está interesada' : `${n.count} personas nuevas están interesadas`} en ${title}.`,
      hint: 'Mira sus perfiles y escribe a quien te convenza.',
      href: n.post ? `${routes.myPosts}?interests=${n.post.id}` : routes.myPosts,
    };
  }
  return {
    icon: <TaskAltIcon />,
    text: `El trabajo ${title}, en el que marcaste “Me interesa”, ya se cubrió.`,
    hint: 'Gracias por postular: mira otros trabajos.',
    href: routes.posts,
  };
}

// Mis notificaciones. Al abrir la página se marcan como leídas; las que eran nuevas siguen resaltadas hasta salir.
export default function NotificationList({ initial }: { initial: NotificationListResponse }) {
  const [fresh] = useState(() => new Set(initial.items.filter((n) => !n.read).map((n) => n.id)));

  useEffect(() => {
    if (initial.unread === 0) return;
    notificationsApi
      .markAllRead()
      .then(notifyNotificationsChanged)
      .catch(() => undefined);
  }, [initial.unread]);

  return (
    <>
      <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '2rem', md: '2.5rem' } }}>
        Notificaciones
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 0.5, mb: 3 }}>
        Interesados en tus avisos y novedades de los trabajos a los que postulaste.
      </Typography>

      {initial.items.length === 0 ? (
        <Card sx={{ p: { xs: 4, md: 6 }, textAlign: 'center' }}>
          <NotificationsNoneIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
          <Typography variant="h6" component="p" sx={{ mt: 1 }}>
            No tienes notificaciones
          </Typography>
          <Typography sx={{ color: 'text.secondary', mt: 0.5, mb: 2.5 }}>
            Aquí verás cuando alguien se interese en tus avisos “Se necesita”.
          </Typography>
          <Button component={Link} href={routes.posts} variant="outlined" color="secondary">
            Ver trabajos
          </Button>
        </Card>
      ) : (
        <Card>
          <List disablePadding>
            {initial.items.map((n, i) => {
              const { icon, text, hint, href } = describe(n);
              const isNew = fresh.has(n.id);
              return (
                <Box key={n.id}>
                  {i > 0 && <Divider component="div" />}
                  <ListItemButton
                    component={Link}
                    href={href}
                    sx={{ px: { xs: 2, sm: 3 }, py: 2, gap: 2, alignItems: 'flex-start', bgcolor: isNew ? 'action.hover' : undefined }}
                  >
                    <Avatar
                      sx={{ bgcolor: isNew ? 'primary.main' : 'action.selected', color: isNew ? 'primary.contrastText' : 'text.secondary' }}
                    >
                      {icon}
                    </Avatar>
                    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                      <Typography sx={{ fontWeight: isNew ? 700 : 500, overflowWrap: 'anywhere' }}>{text}</Typography>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        {hint}
                      </Typography>
                    </Box>
                    <Stack spacing={0.5} sx={{ alignItems: 'flex-end', flexShrink: 0 }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
                        {publishedLabel(n.updatedAt)}
                      </Typography>
                      {isNew && <Chip size="small" color="primary" label="Nueva" />}
                    </Stack>
                  </ListItemButton>
                </Box>
              );
            })}
          </List>
        </Card>
      )}
    </>
  );
}
