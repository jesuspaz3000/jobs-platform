import { Suspense } from 'react';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import { postIdSchema, postListQuerySchema, TRADES } from '@jobs/contracts';
import FreshOnNavigation from '@/components/providers/FreshOnNavigation';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';
import { PostBrowser, PostFilters, PostsEmpty } from '@/features/posts';
import { getPost, getPosts } from '@/features/posts/api/posts.server';
import { parseRegionCookie, REGION_COOKIE } from '@/features/region/cookies';
import { workersHref } from '@/features/workers/lib/query';

export const metadata: Metadata = {
  title: 'Trabajos de construcción',
  description: 'Se necesitan albañiles, fierreros, electricistas, gasfiteros, ingenieros, arquitectos y más, en tu zona.',
};

type SearchParams = Record<string, string | string[] | undefined>;

/** Un solo valor por parámetro (?trade=a&trade=b -> "a"). */
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// Avisos "Se necesita" con filtros en la URL (?trade=&district=&province=&page=). Los trabajadores: /workers.
// Sin provincia en la URL se usa la zona elegida (cookie). ?post= es el aviso abierto en el panel derecho.
async function PostsContent({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [params, cookieStore] = await Promise.all([searchParams, cookies()]);
  const region = parseRegionCookie(cookieStore.get(REGION_COOKIE)?.value);
  const query = postListQuerySchema.parse({
    type: 'HIRING',
    trade: first(params.trade),
    district: first(params.district),
    province: first(params.province) ?? region?.provinceCode,
    page: first(params.page),
  });
  const filters = { trade: query.trade, district: query.district, province: query.province };
  // Links anteriores al directorio de trabajadores.
  if (first(params.type) === 'AVAILABLE') redirect(workersHref(filters));
  const data = await getPosts(query);
  // Aviso del panel derecho: el del link (?post=) o el primero de la página.
  const requested = postIdSchema.safeParse(first(params.post));
  const openId = requested.success ? requested.data : data.items[0]?.id;
  const initial = openId ? await getPost(openId).catch(() => null) : null;
  if (initial?.type === 'AVAILABLE') redirect(routes.post(initial.id));
  const tradeName = TRADES.find((t) => t.slug === query.trade)?.name;

  return (
    <>
      <PostFilters value={filters} />
      <Typography sx={{ mt: 3, mb: 2, color: 'text.secondary' }} aria-live="polite">
        {data.total === 1 ? '1 aviso' : `${data.total} avisos`}
        {tradeName ? ` para ${tradeName.toLowerCase()}` : ''}
      </Typography>
      {data.items.length > 0 ? (
        // Fresh: al volver al listado (p. ej. después de editar un aviso) muestra los datos nuevos.
        <FreshOnNavigation>
          <PostBrowser
            // key: con otros filtros o página, la lista arranca de nuevo (con su primer aviso abierto).
            key={`${JSON.stringify(filters)}-${data.page}`}
            posts={data.items}
            filters={filters}
            page={data.page}
            totalPages={data.totalPages}
            initial={initial}
          />
        </FreshOnNavigation>
      ) : (
        <PostsEmpty filtered={!!(query.trade || query.district)} />
      )}
    </>
  );
}

export default function PostsPage({ searchParams }: PageProps<'/jobs'>) {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', mb: 3 }}>
        <Box>
          <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '2rem', md: '2.6rem' } }}>
            Se necesita personal
          </Typography>
          <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>
            Trabajos para maestros, operarios, ayudantes, ingenieros y arquitectos. Mira sin registrarte; ingresa para contactar.
          </Typography>
        </Box>
        <Button component={Link} href={`${routes.newPost}?type=HIRING`} variant="contained" size="large" startIcon={<AddIcon />}>
          Publicar aviso
        </Button>
      </Box>
      <Suspense
        fallback={
          <Box sx={{ py: 12, display: 'grid', placeItems: 'center' }}>
            <CircularProgress aria-label="Cargando avisos" />
          </Box>
        }
      >
        <PostsContent searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
