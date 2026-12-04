import { Suspense } from 'react';
import type { Metadata } from 'next';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { adminTradeStatsQuerySchema } from '@jobs/contracts';
import { TradeStats } from '@/features/admin-trades';
import { getTradeStats } from '@/features/admin-trades/api/trades.server';

export const metadata: Metadata = { title: 'Oficios' };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// Filtros en la URL (?q=&group=&balance=&sort=&page=&pageSize=). Dentro de <Suspense>: navegación instantánea.
async function TradeStatsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const query = adminTradeStatsQuerySchema.parse({
    q: first(params.q),
    group: first(params.group),
    balance: first(params.balance),
    sort: first(params.sort),
    page: first(params.page),
    pageSize: first(params.pageSize),
  });
  return <TradeStats data={await getTradeStats(query)} />;
}

export default function AdminTradesPage({ searchParams }: PageProps<'/admin/trades'>) {
  return (
    <Suspense
      fallback={
        <Box sx={{ py: 12, display: 'grid', placeItems: 'center' }}>
          <CircularProgress aria-label="Cargando oficios" />
        </Box>
      }
    >
      <TradeStatsContent searchParams={searchParams} />
    </Suspense>
  );
}
