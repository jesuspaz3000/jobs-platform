'use client';

import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import HandymanIcon from '@mui/icons-material/Handyman';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';
import PlaceIcon from '@mui/icons-material/Place';
import { experienceLabel, payLabel, type TradeGroup, TRADES, type TradeSlug, type WorkerSummary } from '@jobs/contracts';
import TextLink from '@/components/ui/TextLink';
import { DEFAULT_TRADE_ICON, TRADE_ICONS } from '@/components/ui/trade-icons';
import { routes } from '@/config/routes';
import { mediaSrc } from '@/lib/media';
import { initials } from '@/lib/person';

const COVER_HEIGHT = 132;
const AVATAR_SIZE = 76;

/** Oficio o categoría que se está buscando. */
export type Wanted = { trade?: TradeSlug; group?: TradeGroup };

/** Oficios que caben en la tarjeta: primero el que se está buscando. */
function cardTrades(worker: WorkerSummary, { trade, group }: Wanted) {
  const isWanted = (slug: TradeSlug) => (trade ? slug === trade : TRADES.find((t) => t.slug === slug)?.group === group);
  const sorted = [...worker.trades].sort((a, b) => Number(isWanted(b.slug)) - Number(isWanted(a.slug)));
  return { main: sorted[0], others: sorted.slice(1) };
}

/** Portada: hasta 3 fotos de sus trabajos, o el ícono de su oficio. */
function Cover({ worker, trade }: { worker: WorkerSummary; trade?: TradeSlug }) {
  const [first, ...rest] = worker.images;
  return (
    <Box sx={{ position: 'relative', height: COVER_HEIGHT, bgcolor: 'action.hover', overflow: 'hidden' }}>
      {first ? (
        <Box
          sx={{
            height: '100%',
            display: 'grid',
            gap: '2px',
            gridTemplateColumns: rest.length ? '2fr 1fr' : '1fr',
            gridTemplateRows: rest.length > 1 ? '1fr 1fr' : '1fr',
          }}
        >
          {worker.images.map((image, i) => (
            <Box
              key={image.id}
              component="img"
              src={mediaSrc(image.url)}
              alt=""
              loading="lazy"
              sx={{
                width: '100%',
                height: '100%',
                minHeight: 0,
                objectFit: 'cover',
                display: 'block',
                gridRow: i === 0 ? '1 / -1' : 'auto',
              }}
            />
          ))}
        </Box>
      ) : (
        <Box sx={{ height: '100%', display: 'grid', placeItems: 'center', color: 'text.disabled', '& svg': { fontSize: 56 } }}>
          {(trade && TRADE_ICONS[trade]) ?? DEFAULT_TRADE_ICON}
        </Box>
      )}
      {worker.worksCount > 0 && (
        <Box
          sx={{
            position: 'absolute',
            right: 8,
            bottom: 8,
            px: 1,
            py: 0.25,
            borderRadius: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            bgcolor: 'rgba(0,0,0,0.65)',
            color: 'common.white',
            fontSize: '0.8rem',
            fontWeight: 600,
          }}
        >
          <PhotoLibraryIcon sx={{ fontSize: 16 }} /> {worker.worksCount === 1 ? '1 trabajo' : `${worker.worksCount} trabajos`}
        </Box>
      )}
    </Box>
  );
}

/** Tarjeta de una persona: sus trabajos en fotos, qué hace, cuánta experiencia tiene y dónde. Abre su perfil. */
export default function WorkerCard({ worker, wanted }: { worker: WorkerSummary; wanted: Wanted }) {
  const { main, others } = cardTrades(worker, wanted);
  const years = experienceLabel(main?.yearsExperience);
  const place = [...new Set([worker.districtName, worker.provinceName])].filter(Boolean).join(', ');
  const moreSkills = worker.skillsCount - worker.skills.length;

  return (
    <Card
      component="article"
      sx={{
        position: 'relative',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        transition: 'border-color .15s, box-shadow .15s',
        '&:hover, &:focus-within': { borderColor: 'primary.main', boxShadow: 3 },
      }}
    >
      <Cover worker={worker} trade={main?.slug} />

      <Box sx={{ px: 2, pb: 2, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        <Avatar
          src={mediaSrc(worker.avatar?.url)}
          alt=""
          sx={{
            width: AVATAR_SIZE,
            height: AVATAR_SIZE,
            mt: `-${AVATAR_SIZE / 2}px`,
            // position: por encima de la portada.
            position: 'relative',
            fontSize: 26,
            fontWeight: 700,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            border: 4,
            borderColor: 'background.paper',
          }}
        >
          {initials(worker)}
        </Avatar>

        <Typography component="h2" sx={{ mt: 1, fontWeight: 700, fontSize: '1.15rem', lineHeight: 1.2, overflowWrap: 'anywhere' }}>
          {/* El link cubre toda la tarjeta (los demás links van por encima). */}
          <TextLink
            href={routes.publicProfile(worker.id)}
            underline="none"
            sx={{ color: 'text.primary', '&::after': { content: '""', position: 'absolute', inset: 0 } }}
          >
            {worker.firstName} {worker.lastName}
          </TextLink>
        </Typography>

        {main && (
          <Typography sx={{ mt: 0.5, fontWeight: 700, color: 'warning.main', lineHeight: 1.3 }}>
            {main.name}
            {years && (
              <Box component="span" sx={{ fontWeight: 500, color: 'text.secondary' }}>
                {' · '}
                {years}
              </Box>
            )}
          </Typography>
        )}
        {others.length > 0 && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            También: {others.map((t) => t.name).join(', ')}
          </Typography>
        )}
        {worker.headline && (
          <Typography
            variant="body2"
            sx={{
              mt: 1,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              overflowWrap: 'anywhere',
            }}
          >
            {worker.headline}
          </Typography>
        )}

        <Stack
          direction="row"
          useFlexGap
          sx={{ mt: 1.25, flexWrap: 'wrap', columnGap: 2, rowGap: 0.5, color: 'text.secondary', '& svg': { fontSize: 18 } }}
        >
          {place && (
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
              <PlaceIcon />
              <Typography variant="body2">{place}</Typography>
            </Stack>
          )}
          {worker.hasOwnTools && (
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <HandymanIcon />
              <Typography variant="body2">Herramientas propias</Typography>
            </Stack>
          )}
        </Stack>

        {worker.skills.length > 0 && (
          <Stack direction="row" useFlexGap sx={{ mt: 1.5, flexWrap: 'wrap', gap: 0.75 }}>
            {worker.skills.map((skill) => (
              <Chip key={skill} size="small" variant="outlined" label={skill} />
            ))}
            {moreSkills > 0 && <Chip size="small" label={`+${moreSkills}`} aria-label={`y ${moreSkills} más`} />}
          </Stack>
        )}

        <Box sx={{ mt: 'auto', pt: 2 }}>
          {worker.ad && (
            <Typography variant="body2" sx={{ pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
              <Box component="span" sx={{ fontWeight: 700 }}>
                {payLabel(worker.ad)}
              </Box>
              {' · '}
              <TextLink href={routes.post(worker.ad.id)} sx={{ position: 'relative', zIndex: 1, fontWeight: 600 }}>
                Ver su aviso
              </TextLink>
            </Typography>
          )}
        </Box>
      </Box>
    </Card>
  );
}
