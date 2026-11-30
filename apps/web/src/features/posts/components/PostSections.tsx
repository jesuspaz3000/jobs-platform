'use client';

import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ConstructionIcon from '@mui/icons-material/Construction';
import EventIcon from '@mui/icons-material/Event';
import GroupsIcon from '@mui/icons-material/Groups';
import PaymentsIcon from '@mui/icons-material/Payments';
import PlaceIcon from '@mui/icons-material/Place';
import ScheduleIcon from '@mui/icons-material/Schedule';
import ShieldIcon from '@mui/icons-material/Shield';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { payLabel, POST_TYPES, type PostAuthor, type PostResponse } from '@jobs/contracts';
import ShareButton from '@/components/ui/ShareButton';
import TextLink from '@/components/ui/TextLink';
import { routes } from '@/config/routes';
import { mediaSrc } from '@/lib/media';
import { initials } from '@/lib/person';
import { durationLabel, placeLabel, postWhatsappLink, startLabel } from '../lib/format';

// Partes del detalle de un aviso: las usan la página del aviso y el panel derecho del listado.

const WHATSAPP_GREEN = '#25D366';

function Fact({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
      <Box sx={{ color: 'warning.main', display: 'flex', mt: 0.25 }}>{icon}</Box>
      <Box>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {label}
        </Typography>
        <Typography component="div" sx={{ fontWeight: 600 }}>
          {children}
        </Typography>
      </Box>
    </Stack>
  );
}

/** Condiciones del aviso: oficios, lugar, pago, personas, inicio y duración. */
export function PostFacts({ post, columns = 2 }: { post: PostResponse; columns?: 1 | 2 }) {
  const start = startLabel(post.startDate);
  const duration = durationLabel(post.duration);
  return (
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: columns === 2 ? '1fr 1fr' : '1fr' } }}>
      <Fact icon={<ConstructionIcon />} label={post.type === 'HIRING' ? 'Oficios que busca' : 'Oficios'}>
        {post.trades.map((t) => t.name).join(', ')}
      </Fact>
      <Fact icon={<PlaceIcon />} label="Lugar">
        {placeLabel(post)}
        {post.locationReference && (
          <Typography component="span" sx={{ display: 'block', fontWeight: 400, color: 'text.secondary' }}>
            {post.locationReference}
          </Typography>
        )}
      </Fact>
      <Fact icon={<PaymentsIcon />} label="Pago">
        {payLabel(post)}
      </Fact>
      {post.workersNeeded && (
        <Fact icon={<GroupsIcon />} label="Personas">
          {post.workersNeeded === 1 ? 'Se necesita 1 persona' : `Se necesitan ${post.workersNeeded} personas`}
        </Fact>
      )}
      {start && (
        <Fact icon={<EventIcon />} label="Inicio">
          {start}
        </Fact>
      )}
      {duration && (
        <Fact icon={<ScheduleIcon />} label="Duración">
          {duration}
        </Fact>
      )}
    </Box>
  );
}

/** WhatsApp (con el mensaje ya escrito) y compartir. */
export function PostContact({ post, direction = 'column' }: { post: PostResponse; direction?: 'row' | 'column' }) {
  const shareText = `${POST_TYPES[post.type]}: ${post.title} · ${placeLabel(post)} · ${payLabel(post)}`;
  return (
    <Stack direction={{ xs: 'column', sm: direction }} spacing={1.5}>
      {post.whatsappPhone ? (
        <Button
          component="a"
          href={postWhatsappLink(post.whatsappPhone, post.title)}
          target="_blank"
          rel="noopener noreferrer"
          size="large"
          variant="contained"
          startIcon={<WhatsAppIcon />}
          sx={{ bgcolor: WHATSAPP_GREEN, color: '#08260f', '&:hover': { bgcolor: '#1ebe5a' }, flexGrow: direction === 'row' ? 1 : 0 }}
        >
          Escribir por WhatsApp
        </Button>
      ) : (
        <Typography variant="body2" sx={{ color: 'text.secondary', alignSelf: 'center' }}>
          Este aviso ya no recibe mensajes.
        </Typography>
      )}
      <ShareButton
        title={post.title}
        text={shareText}
        path={routes.post(post.id)}
        label="Compartir"
        variant="outlined"
        color="secondary"
        size="large"
      />
    </Stack>
  );
}

/** Quién publicó, con link a su perfil (oficios y fotos de sus trabajos). */
export function PostAuthorBox({ author }: { author: PostAuthor }) {
  const name = `${author.firstName} ${author.lastName}`;
  return (
    <Box>
      <Typography variant="overline" sx={{ color: 'text.secondary' }}>
        Publicado por
      </Typography>
      <Stack direction="row" spacing={1.5} sx={{ mt: 1, alignItems: 'center' }}>
        <Avatar
          src={mediaSrc(author.avatar?.url)}
          alt={name}
          sx={{ width: 52, height: 52, bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 700 }}
        >
          {initials(author)}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 700 }}>{name}</Typography>
          {author.headline && (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {author.headline}
            </Typography>
          )}
        </Box>
      </Stack>
      <TextLink href={routes.publicProfile(author.id)} sx={{ display: 'inline-block', mt: 1.5, fontWeight: 600, color: 'warning.main' }}>
        Ver su perfil y trabajos
      </TextLink>
    </Box>
  );
}

export function SafetyTip() {
  return (
    <Alert severity="info" icon={<ShieldIcon />}>
      Antes de empezar, acuerden el pago y el trabajo por escrito (un mensaje de WhatsApp sirve). No adelantes dinero a desconocidos.
    </Alert>
  );
}
