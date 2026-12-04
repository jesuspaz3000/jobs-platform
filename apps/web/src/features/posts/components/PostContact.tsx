'use client';

import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { payLabel, POST_TYPES, type PostOwnerStats, type PostResponse } from '@jobs/contracts';
import WhatsAppButton from '@/components/contact/WhatsAppButton';
import ShareButton from '@/components/ui/ShareButton';
import TextLink from '@/components/ui/TextLink';
import { routes } from '@/config/routes';
import { postsApi } from '../api/posts.api';
import { contactsLabel, placeLabel, postWhatsappText } from '../lib/format';
import InterestButton from './InterestButton';

type Props = {
  post: PostResponse;
  direction?: 'row' | 'column';
  onInterestChange?: (interested: boolean) => void;
};

/** Contactar (WhatsApp o "Me interesa", según eligió el autor) y compartir. */
export default function PostContact({ post, direction = 'column', onInterestChange }: Props) {
  const shareText = `${POST_TYPES[post.type]}: ${post.title} · ${placeLabel(post)} · ${payLabel(post)}`;
  return (
    <Stack direction={{ xs: 'column', sm: direction }} spacing={1.5} sx={{ alignItems: { sm: direction === 'row' ? 'flex-start' : 'stretch' } }}>
      {post.stats ? (
        <OwnerSummary stats={post.stats} />
      ) : !post.canContact ? (
        <Typography variant="body2" sx={{ color: 'text.secondary', alignSelf: 'center' }}>
          Este aviso ya no recibe mensajes.
        </Typography>
      ) : post.contactMode === 'INTEREST' ? (
        <InterestButton key={`${post.id}-${post.myInterest}`} post={post} onChange={onInterestChange} />
      ) : (
        <WhatsAppButton
          key={post.id}
          request={() => postsApi.contact(post.id)}
          text={postWhatsappText(post.title)}
          next={routes.post(post.id)}
        />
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

function OwnerSummary({ stats }: { stats: PostOwnerStats }) {
  return (
    <Typography sx={{ flexGrow: 1, alignSelf: 'center', color: 'text.secondary' }}>
      {contactsLabel(stats)}{' '}
      <TextLink href={routes.myPosts} sx={{ fontWeight: 600 }}>
        Ver en Mis avisos
      </TextLink>
    </Typography>
  );
}
