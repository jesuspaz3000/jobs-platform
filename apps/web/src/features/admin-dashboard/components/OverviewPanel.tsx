'use client';

import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CampaignIcon from '@mui/icons-material/Campaign';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ConstructionIcon from '@mui/icons-material/Construction';
import EngineeringIcon from '@mui/icons-material/Engineering';
import GroupIcon from '@mui/icons-material/Group';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import {
  type AdminOverview,
  OVERVIEW_NEW_DAYS,
  POST_STATUSES,
  POST_TYPES,
  type SessionUser,
  TRADE_STATS_DAYS,
  USER_ROLES,
} from '@jobs/contracts';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';
import { dayLabel } from '@/features/admin-users/lib/format';
import { brand } from '@/theme/palette';
import StatCard from './StatCard';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const withQuery = (path: string, query: Record<string, string>) => `${path}?${new URLSearchParams(query)}`;

/** Bienvenida: saludo, lo más importante en una frase y accesos directos. */
function Welcome({ user, greeting, data }: { user: SessionUser; greeting: string; data: AdminOverview }) {
  const { posts, workersAvailable } = data;
  return (
    <Card
      sx={{
        p: { xs: 3, md: 4 },
        bgcolor: brand.steel,
        color: 'common.white',
        borderColor: 'transparent',
        borderLeft: 6,
        borderLeftColor: 'primary.main',
      }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
        <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '1.8rem', md: '2.2rem' } }}>
          {greeting}, {user.firstName}
        </Typography>
        <Chip size="small" color="primary" label={USER_ROLES[user.role]} />
      </Stack>
      <Typography sx={{ mt: 1, color: 'grey.300', maxWidth: 720 }}>
        Hoy hay {plural(posts.hiring, 'aviso', 'avisos')} “Se necesita” pidiendo {plural(posts.peopleNeeded, 'persona', 'personas')}, y{' '}
        {plural(workersAvailable, 'persona disponible', 'personas disponibles')} en el directorio.
      </Typography>
      <Stack direction="row" sx={{ mt: 3, gap: 1.5, flexWrap: 'wrap' }}>
        <Button variant="contained" component={Link} href={routes.admin.posts} startIcon={<CampaignIcon />}>
          Moderar avisos
        </Button>
        <Button
          variant="outlined"
          component={Link}
          href={routes.admin.users}
          startIcon={<GroupIcon />}
          sx={{ color: 'common.white', borderColor: 'grey.600', '&:hover': { borderColor: 'common.white' } }}
        >
          {user.role === 'ADMIN' ? 'Usuarios y registro asistido' : 'Usuarios'}
        </Button>
        <Button
          variant="outlined"
          component={Link}
          href={routes.admin.trades}
          startIcon={<ConstructionIcon />}
          sx={{ color: 'common.white', borderColor: 'grey.600', '&:hover': { borderColor: 'common.white' } }}
        >
          Oferta y demanda
        </Button>
      </Stack>
    </Card>
  );
}

/** Tarjeta con título, enlace "Ver todo" y una lista. */
function Section({ title, href, action = 'Ver todo', children }: { title: string; href: string; action?: string; children: ReactNode }) {
  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Stack direction="row" sx={{ px: 2.5, pt: 2, pb: 1, alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Typography variant="h6" component="h2" sx={{ fontSize: '1.1rem' }}>
          {title}
        </Typography>
        <Button size="small" component={Link} href={href} endIcon={<ChevronRightIcon />}>
          {action}
        </Button>
      </Stack>
      {children}
    </Card>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <Typography sx={{ px: 2.5, pb: 2.5, color: 'text.secondary' }}>{children}</Typography>;
}

/** Fila de una lista: enlace con texto principal, detalle y algo a la derecha. */
function Row({ href, primary, secondary, end }: { href: string; primary: ReactNode; secondary: ReactNode; end?: ReactNode }) {
  return (
    <ListItemButton component={Link} href={href} sx={{ px: 2.5, gap: 2 }}>
      <ListItemText
        primary={primary}
        secondary={secondary}
        slotProps={{ primary: { noWrap: true, sx: { fontWeight: 600 } }, secondary: { noWrap: true } }}
        sx={{ minWidth: 0 }}
      />
      {end}
    </ListItemButton>
  );
}

type Props = { user: SessionUser; greeting: string; data: AdminOverview };

// Inicio del panel: bienvenida, cifras de la plataforma, lo que hay que atender y lo último que pasó.
export default function OverviewPanel({ user, greeting, data }: Props) {
  const { users, posts } = data;

  const pending = [
    posts.hidden > 0 && {
      href: withQuery(routes.admin.posts, { status: 'HIDDEN' }),
      label: plural(posts.hidden, 'aviso dado de baja', 'avisos dados de baja'),
      hint: 'Revisa si alguno se puede restaurar.',
    },
    users.suspended > 0 && {
      href: withQuery(routes.admin.users, { status: 'SUSPENDED' }),
      label: plural(users.suspended, 'cuenta suspendida', 'cuentas suspendidas'),
      hint: 'No pueden ingresar ni se ven sus avisos.',
    },
    users.pendingFirstLogin > 0 && {
      href: routes.admin.users,
      label: plural(users.pendingFirstLogin, 'registro asistido sin ingresar', 'registros asistidos sin ingresar'),
      hint: 'Su perfil no se ve hasta que ingresen: recuérdales por WhatsApp.',
    },
  ].filter((item) => !!item);

  return (
    <Stack spacing={3}>
      <Welcome user={user} greeting={greeting} data={data} />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Usuarios registrados"
            value={users.total}
            icon={<GroupIcon />}
            caption={`${users.newThisWeek} en los últimos ${OVERVIEW_NEW_DAYS} días`}
            href={routes.admin.users}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Avisos vigentes"
            value={posts.hiring + posts.available}
            icon={<CampaignIcon />}
            caption={`${posts.hiring} se necesita · ${posts.available} disponibles`}
            href={withQuery(routes.admin.posts, { status: 'ACTIVE' })}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Trabajadores disponibles"
            value={data.workersAvailable}
            icon={<EngineeringIcon />}
            caption="En el directorio"
            href={routes.admin.trades}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard label="Contactos pedidos" value={data.contacts} icon={<WhatsAppIcon />} caption={`Últimos ${TRADE_STATS_DAYS} días`} />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Dónde faltan trabajadores" href={withQuery(routes.admin.trades, { balance: 'SHORTAGE' })}>
            {data.shortage.length === 0 ? (
              <Empty>Por ahora hay disponibles para todo lo que se pide.</Empty>
            ) : (
              <List disablePadding sx={{ pb: 1 }}>
                {data.shortage.map((trade) => (
                  <Row
                    key={trade.slug}
                    href={withQuery(routes.admin.trades, { q: trade.name })}
                    primary={trade.name}
                    secondary="Piden más de los que hay disponibles"
                    end={<Chip size="small" color="error" label={`Faltan ${trade.gap}`} />}
                  />
                ))}
              </List>
            )}
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Para atender" href={routes.admin.users} action="Usuarios">
            {pending.length === 0 ? (
              <Empty>Nada pendiente: no hay avisos dados de baja, cuentas suspendidas ni registros sin ingresar.</Empty>
            ) : (
              <List disablePadding sx={{ pb: 1 }}>
                {pending.map((item) => (
                  <Row
                    key={item.label}
                    href={item.href}
                    primary={item.label}
                    secondary={item.hint}
                    end={<ChevronRightIcon color="action" />}
                  />
                ))}
              </List>
            )}
          </Section>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Últimos avisos" href={routes.admin.posts}>
            {data.recentPosts.length === 0 ? (
              <Empty>Todavía no hay avisos.</Empty>
            ) : (
              <List disablePadding sx={{ pb: 1 }}>
                {data.recentPosts.map((post) => (
                  <Row
                    key={post.id}
                    href={withQuery(routes.admin.posts, { q: post.title })}
                    primary={post.title}
                    secondary={`${POST_TYPES[post.type]} · ${post.authorName} · ${post.districtName} · ${dayLabel(post.createdAt)}`}
                    end={
                      post.status !== 'ACTIVE' && (
                        <Chip size="small" label={POST_STATUSES[post.status]} color={post.status === 'HIDDEN' ? 'error' : 'default'} />
                      )
                    }
                  />
                ))}
              </List>
            )}
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Últimas cuentas" href={routes.admin.users}>
            <List disablePadding sx={{ pb: 1 }}>
              {data.recentUsers.map((person) => (
                <Row
                  key={person.id}
                  href={withQuery(routes.admin.users, { q: `${person.firstName} ${person.lastName}` })}
                  primary={`${person.firstName} ${person.lastName}`}
                  secondary={`Desde el ${dayLabel(person.createdAt)} · ${person.lastLoginAt ? `último ingreso ${dayLabel(person.lastLoginAt)}` : 'aún no ingresa'}`}
                  end={
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      {person.role !== 'USER' && (
                        <Chip size="small" label={USER_ROLES[person.role]} color={person.role === 'ADMIN' ? 'primary' : 'info'} />
                      )}
                      {person.status === 'SUSPENDED' && <Chip size="small" label="Suspendida" color="error" />}
                    </Box>
                  }
                />
              ))}
            </List>
          </Section>
        </Grid>
      </Grid>
    </Stack>
  );
}
