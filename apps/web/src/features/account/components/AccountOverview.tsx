'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import CampaignIcon from '@mui/icons-material/Campaign';
import NotificationsIcon from '@mui/icons-material/Notifications';
import VisibilityIcon from '@mui/icons-material/Visibility';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';
import { useAuthStore } from '@/features/auth';
import RecoveryEmail from './RecoveryEmail';

const SHORTCUTS = [
  {
    icon: <AssignmentIndIcon fontSize="large" />,
    title: 'Mi perfil de trabajo',
    text: 'Tus oficios, experiencia y fotos de tus trabajos. Es tu “CV” sin papeles.',
    href: routes.profile,
  },
  {
    icon: <AddCircleIcon fontSize="large" />,
    title: 'Publicar aviso',
    text: 'Busca personal para tu obra o avisa que estás disponible.',
    href: routes.newPost,
  },
  {
    icon: <CampaignIcon fontSize="large" />,
    title: 'Mis avisos',
    text: 'Pausa, marca como cubierto, renueva o edita tus avisos.',
    href: routes.myPosts,
  },
  {
    icon: <NotificationsIcon fontSize="large" />,
    title: 'Notificaciones',
    text: 'Quién se interesó en tus avisos y los trabajos a los que postulaste.',
    href: routes.notifications,
  },
];

// Inicio del área del usuario. Los accesos sin href se habilitan en las próximas entregas.
export default function AccountOverview() {
  const router = useRouter();
  const params = useSearchParams();
  const welcome = params.get('welcome') === '1';
  const { status, user } = useAuthStore();

  // Cookie vencida: el proxy dejó pasar (solo mira que exista) pero la API dice que no hay sesión.
  useEffect(() => {
    if (status === 'anonymous') router.replace(`${routes.login}?next=${encodeURIComponent(routes.account)}`);
  }, [status, router]);

  if (!user) return null;

  return (
    <>
      <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '2rem', md: '2.5rem' } }}>
        Hola, {user.firstName}
      </Typography>
      <Box sx={{ mt: 0.5, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography sx={{ color: 'text.secondary' }}>Este es tu espacio en ChambaPro.</Typography>
        <Button
          component={Link}
          href={routes.publicProfile(user.id)}
          size="small"
          color="secondary"
          variant="outlined"
          startIcon={<VisibilityIcon />}
        >
          Ver mi perfil público
        </Button>
      </Box>

      {welcome && (
        <Alert severity="success" sx={{ mt: 3 }}>
          <AlertTitle>¡Tu cuenta está lista!</AlertTitle>
          Completa tu perfil de trabajo para que los clientes te encuentren: tus oficios, años de experiencia y fotos de obras que hiciste.
          No necesitas CV.
        </Alert>
      )}

      <RecoveryEmail user={user} />

      <Grid container spacing={2} sx={{ mt: 3 }}>
        {SHORTCUTS.map((s) => {
          const content = (
            <Box sx={{ p: 2.5, display: 'flex', gap: 2, alignItems: 'flex-start' }}>
              {/* Ícono en una "placa": el disponible en amarillo; los próximos en gris, pero sin bajar
                  la opacidad del texto (con opacity todo se veía borroso y sin contraste). */}
              <Box
                sx={{
                  flexShrink: 0,
                  width: 48,
                  height: 48,
                  borderRadius: 1.5,
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: s.href ? 'primary.main' : 'action.selected',
                  color: s.href ? 'primary.contrastText' : 'text.secondary',
                  '& svg': { fontSize: 28 },
                }}
              >
                {s.icon}
              </Box>
              <Box>
                <Typography variant="h6" component="h2" sx={{ lineHeight: 1.2 }}>
                  {s.title}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                  {s.text}
                </Typography>
                {!s.href && <Chip size="small" variant="outlined" label="Próximamente" sx={{ mt: 1 }} />}
              </Box>
            </Box>
          );
          return (
            <Grid key={s.title} size={{ xs: 12, sm: 6 }}>
              <Card
                sx={{
                  height: '100%',
                  // El disponible resalta con borde amarillo; los próximos con borde punteado.
                  borderColor: s.href ? 'primary.main' : 'divider',
                  borderStyle: s.href ? 'solid' : 'dashed',
                }}
              >
                {s.href ? (
                  <CardActionArea component={Link} href={s.href} sx={{ height: '100%' }}>
                    {content}
                  </CardActionArea>
                ) : (
                  content
                )}
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </>
  );
}
