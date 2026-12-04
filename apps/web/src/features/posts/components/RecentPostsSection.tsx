import { cookies } from 'next/headers';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import Link from '@/components/ui/Link';
import SectionHeading from '@/features/landing/components/SectionHeading';
import { parseRegionCookie, REGION_COOKIE } from '@/features/region/cookies';
import { getPosts } from '../api/posts.server';
import { postsHref } from '../lib/query';
import PostGrid from './PostGrid';
import PostsEmpty from './PostsEmpty';

const LIMIT = 6;

/**
 * "Avisos recientes en tu zona" para la landing (server component: lee la zona de la cookie).
 * Usar dentro de <Suspense>. Si la API no responde, la sección no se muestra.
 */
export default async function RecentPostsSection() {
  const region = parseRegionCookie((await cookies()).get(REGION_COOKIE)?.value);
  const province = region?.provinceCode;
  const data = await getPosts({ type: 'HIRING', province, pageSize: LIMIT }).catch(() => null);
  if (!data) return null;

  return (
    <Box component="section" id="recent" sx={{ py: { xs: 7, md: 10 }, scrollMarginTop: 72 }}>
      <Container maxWidth="lg">
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', alignItems: { md: 'flex-end' }, mb: 4 }}>
          <SectionHeading
            eyebrow={region ? `${region.provinceName} · ${region.departmentName}` : 'Avisos'}
            title={region ? `Avisos recientes en ${region.provinceName}` : 'Avisos recientes'}
            subtitle="Lo último que se publicó: personal que se necesita en obra."
          />
          {data.total > 0 && (
            <Button component={Link} href={postsHref({ province })} variant="outlined" color="secondary" endIcon={<ArrowForwardIcon />} sx={{ flexShrink: 0 }}>
              Ver todos ({data.total})
            </Button>
          )}
        </Stack>
        {data.items.length > 0 ? <PostGrid posts={data.items} /> : <PostsEmpty filtered={false} />}
      </Container>
    </Box>
  );
}
