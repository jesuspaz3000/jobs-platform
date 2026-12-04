import { Suspense } from 'react';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import EngineeringIcon from '@mui/icons-material/Engineering';
import { workerListQuerySchema } from '@jobs/contracts';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';
import { parseRegionCookie, REGION_COOKIE } from '@/features/region/cookies';
import { WorkerGrid, WorkerPagination, WorkersBrowser, WorkersEmpty } from '@/features/workers';
import { getWorkers } from '@/features/workers/api/workers.server';
import { workersHref } from '@/features/workers/lib/query';

export const metadata: Metadata = {
  title: 'Trabajadores de construcción',
  description:
    'Albañiles, electricistas, gasfiteros, maestros de obra, ingenieros y arquitectos disponibles en tu zona, con fotos de sus trabajos.',
};

type SearchParams = Record<string, string | string[] | undefined>;

// Directorio de personas con filtros en la URL. Sin provincia en la URL se usa la zona elegida (cookie).
async function WorkersContent({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [params, cookieStore] = await Promise.all([searchParams, cookies()]);
  const region = parseRegionCookie(cookieStore.get(REGION_COOKIE)?.value);
  // Un solo valor por parámetro (?trade=a&trade=b -> "a").
  const single = Object.fromEntries(Object.entries(params).map(([key, v]) => [key, Array.isArray(v) ? v[0] : v]));
  const query = workerListQuerySchema.parse({ ...single, pageSize: undefined, province: single.province ?? region?.provinceCode });
  const { q, group, trade, district, province, years, tools, photos, ad, sort, page } = query;
  const filters = { q, group, trade, district, province, years, tools, photos, ad, sort };
  const data = await getWorkers(query);
  // Página que ya no existe (link viejo): a la última.
  if (data.items.length === 0 && data.total > 0) redirect(workersHref(filters, data.totalPages));

  return (
    <WorkersBrowser value={filters} total={data.total}>
      {data.items.length > 0 ? (
        <>
          <WorkerGrid workers={data.items} wanted={{ trade, group }} />
          <WorkerPagination filters={filters} page={page} totalPages={data.totalPages} />
        </>
      ) : (
        <WorkersEmpty filtered={[q, group, trade, district, years, tools, photos, ad].some(Boolean)} />
      )}
    </WorkersBrowser>
  );
}

export default function WorkersPage({ searchParams }: PageProps<'/workers'>) {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', mb: 3 }}>
        <Box>
          <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '2rem', md: '2.6rem' } }}>
            Trabajadores disponibles
          </Typography>
          <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>
            Maestros, especialistas y profesionales de tu zona, con su experiencia y fotos de sus trabajos.
          </Typography>
        </Box>
        <Button component={Link} href={`${routes.newPost}?type=AVAILABLE`} variant="contained" size="large" startIcon={<EngineeringIcon />}>
          Estoy disponible
        </Button>
      </Box>
      <Suspense
        fallback={
          <Box sx={{ py: 12, display: 'grid', placeItems: 'center' }}>
            <CircularProgress aria-label="Cargando trabajadores" />
          </Box>
        }
      >
        <WorkersContent searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
