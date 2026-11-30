import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import EventIcon from '@mui/icons-material/Event';
import GroupsIcon from '@mui/icons-material/Groups';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';
import PlaceIcon from '@mui/icons-material/Place';
import { payLabel, type PostSummary } from '@jobs/contracts';
import Link from '@/components/ui/Link';
import { DEFAULT_TRADE_ICON, TRADE_ICONS } from '@/components/ui/trade-icons';
import { routes } from '@/config/routes';
import { initials } from '@/lib/person';
import { mediaSrc } from '@/lib/media';
import { placeLabel, publishedLabel, startLabel } from '../lib/format';
import PostTypeChip from './PostTypeChip';

function Fact({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: 'text.secondary', '& svg': { fontSize: 18 } }}>
      {icon}
      <Typography variant="body2" sx={{ color: 'inherit' }}>
        {children}
      </Typography>
    </Stack>
  );
}

/** Tarjeta de un aviso: foto (o el ícono del oficio), qué se busca, cuánto paga, dónde y quién publica. */
export default function PostCard({ post }: { post: PostSummary }) {
  const start = startLabel(post.startDate);
  const mainTrade = post.trades[0]?.slug;

  return (
    <Card sx={{ height: '100%' }}>
      <CardActionArea component={Link} href={routes.post(post.id)} sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        <Box sx={{ position: 'relative', aspectRatio: '16 / 9', bgcolor: 'action.hover', overflow: 'hidden' }}>
          {post.cover ? (
            <Box
              component="img"
              src={mediaSrc(post.cover.url)}
              alt=""
              loading="lazy"
              sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <Box sx={{ height: '100%', display: 'grid', placeItems: 'center', color: 'text.disabled', '& svg': { fontSize: 64 } }}>
              {(mainTrade && TRADE_ICONS[mainTrade]) ?? DEFAULT_TRADE_ICON}
            </Box>
          )}
          <PostTypeChip type={post.type} sx={{ position: 'absolute', top: 10, left: 10, boxShadow: 2 }} />
          {post.imagesCount > 1 && (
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
              <PhotoLibraryIcon sx={{ fontSize: 16 }} /> {post.imagesCount}
            </Box>
          )}
        </Box>

        <Box sx={{ p: 2, flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
          <Typography
            component="h3"
            sx={{
              fontWeight: 700,
              fontSize: '1.05rem',
              lineHeight: 1.3,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {post.title}
          </Typography>
          <Typography sx={{ fontWeight: 800, color: 'warning.main' }}>{payLabel(post)}</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {post.trades.map((t) => t.name).join(' · ')}
          </Typography>
          <Stack spacing={0.5}>
            <Fact icon={<PlaceIcon />}>{placeLabel(post)}</Fact>
            {post.workersNeeded && (
              <Fact icon={<GroupsIcon />}>
                {post.workersNeeded === 1 ? '1 persona' : `${post.workersNeeded} personas`}
              </Fact>
            )}
            {start && <Fact icon={<EventIcon />}>{start}</Fact>}
          </Stack>

          <Stack direction="row" spacing={1} sx={{ mt: 'auto', pt: 1.5, alignItems: 'center', borderTop: 1, borderColor: 'divider' }}>
            <Avatar src={mediaSrc(post.author.avatar?.url)} sx={{ width: 28, height: 28, fontSize: 13, bgcolor: 'secondary.main' }}>
              {initials(post.author)}
            </Avatar>
            <Typography variant="body2" sx={{ flexGrow: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {post.author.firstName} {post.author.lastName.charAt(0)}.
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', flexShrink: 0 }}>
              {publishedLabel(post.createdAt)}
            </Typography>
          </Stack>
        </Box>
      </CardActionArea>
    </Card>
  );
}
