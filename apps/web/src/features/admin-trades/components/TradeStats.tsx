'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip, { type ChipProps } from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import {
  type AdminTradeStatsResponse,
  type AdminTradeStatsRow,
  TRADE_BALANCES,
  TRADE_GROUPS,
  TRADE_STATS_DAYS,
  TRADE_STATS_SORTS,
  TRADES,
  type TradeBalance,
  tradeBalance,
} from '@jobs/contracts';
import DataTable, { type Column } from '@/components/data-table/DataTable';
import TableFilterSelect from '@/components/data-table/TableFilterSelect';
import TableSearch from '@/components/data-table/TableSearch';
import TextLink from '@/components/ui/TextLink';
import { postsHref } from '@/features/posts/lib/query';
import { workersHref } from '@/features/workers/lib/query';

const BALANCE: Record<TradeBalance, { color: ChipProps['color']; hint: string }> = {
  SHORTAGE: { color: 'error', hint: 'Piden más personas de las que hay disponibles: sal a buscarlas.' },
  NO_DEMAND: { color: 'info', hint: 'Hay disponibles y ningún aviso los pide: falta difundir entre clientes.' },
  BALANCED: { color: 'success', hint: 'Hay disponibles para lo que se pide.' },
  EMPTY: { color: 'default', hint: 'Nadie lo pide ni lo ofrece todavía.' },
};

/** Encabezado con explicación al pasar el mouse. */
function Hint({ label, hint }: { label: string; hint: string }) {
  return (
    <Tooltip title={hint}>
      <Box component="span" sx={{ cursor: 'help' }}>
        {label}
      </Box>
    </Tooltip>
  );
}

/** Número con link al listado público (en otra pestaña); 0 sin link. */
function Count({ value, href, label }: { value: number; href: string; label: string }) {
  if (value === 0)
    return (
      <Box component="span" sx={{ color: 'text.disabled' }}>
        0
      </Box>
    );
  return (
    <TextLink href={href} target="_blank" aria-label={`${value}. ${label}`} sx={{ fontWeight: 600 }}>
      {value}
    </TextLink>
  );
}

const columns: Column<AdminTradeStatsRow>[] = [
  {
    key: 'name',
    header: 'Oficio',
    render: (row) => (
      <>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {row.name}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {TRADE_GROUPS[row.group]}
        </Typography>
      </>
    ),
  },
  {
    key: 'needed',
    header: <Hint label="Personas pedidas" hint="Lo que piden los avisos “Se necesita” vigentes. Un aviso sin número cuenta como 1." />,
    align: 'right',
    render: (row) => <Count value={row.peopleNeeded} href={postsHref({ trade: row.slug })} label={`Ver avisos de ${row.name}`} />,
  },
  {
    key: 'posts',
    header: 'Avisos',
    align: 'right',
    render: (row) => row.openPosts,
  },
  {
    key: 'available',
    header: <Hint label="Disponibles" hint="Personas que salen en Trabajadores con este oficio." />,
    align: 'right',
    render: (row) => <Count value={row.available} href={workersHref({ trade: row.slug })} label={`Ver trabajadores de ${row.name}`} />,
  },
  {
    key: 'profiles',
    header: <Hint label="Con perfil" hint="Tienen el oficio en su perfil, busquen trabajo o no." />,
    align: 'right',
    render: (row) => row.profiles,
  },
  {
    key: 'contacts',
    header: <Hint label={`Contactos (${TRADE_STATS_DAYS} días)`} hint="WhatsApp pedidos y “Me interesa” en avisos de este oficio." />,
    align: 'right',
    render: (row) => row.contacts,
  },
  {
    key: 'balance',
    header: 'Situación',
    nowrap: true,
    render: (row) => {
      const balance = tradeBalance(row);
      return (
        <Tooltip title={BALANCE[balance].hint}>
          <Chip size="small" label={TRADE_BALANCES[balance]} color={BALANCE[balance].color} />
        </Tooltip>
      );
    },
  },
];

/** Sin "Donde más falta": es la opción vacía (el orden por defecto). */
const SORT_OPTIONS = Object.fromEntries(Object.entries(TRADE_STATS_SORTS).filter(([key]) => key !== 'gap'));

/** Oferta y demanda por oficio: a quién salir a buscar y qué falta difundir. */
export default function TradeStats({ data }: { data: AdminTradeStatsResponse }) {
  return (
    <>
      <Typography variant="h3" component="h1" sx={{ fontSize: '2.2rem' }}>
        Oficios
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>
        Qué se pide y qué hay disponible en toda la plataforma. Toca un número para abrir el listado público. Los oficios se agregan desde
        el código (con su ícono y sus tareas sugeridas).
      </Typography>

      <Alert severity={data.shortage.length ? 'warning' : 'success'} sx={{ mt: 3 }}>
        {data.shortage.length
          ? `Faltan trabajadores en ${data.shortage.length === 1 ? '1 oficio' : `${data.shortage.length} oficios`}: ${data.shortage
              .map((s) => `${s.name} (${s.gap})`)
              .join(', ')}.`
          : 'Por ahora hay trabajadores disponibles para todo lo que se pide.'}
      </Alert>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 3 }}>
        <TableSearch placeholder="Buscar oficio" />
        <TableFilterSelect param="group" label="Tipo" options={TRADE_GROUPS} />
        <TableFilterSelect param="balance" label="Situación" options={TRADE_BALANCES} />
        <TableFilterSelect param="sort" label="Ordenar por" options={SORT_OPTIONS} emptyLabel={TRADE_STATS_SORTS.gap} />
      </Stack>

      <DataTable
        columns={columns}
        data={data}
        getRowId={(row) => TRADES.findIndex((t) => t.slug === row.slug)}
        emptyMessage="No hay oficios con esos filtros."
        aria-label="Oferta y demanda por oficio"
      />
    </>
  );
}
