'use client';

import { useEffect, useLayoutEffect, useOptimistic, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ApartmentIcon from '@mui/icons-material/Apartment';
import ClearIcon from '@mui/icons-material/Clear';
import ConstructionIcon from '@mui/icons-material/Construction';
import GroupsIcon from '@mui/icons-material/Groups';
import HandymanIcon from '@mui/icons-material/Handyman';
import SearchIcon from '@mui/icons-material/Search';
import TuneIcon from '@mui/icons-material/Tune';
import { TRADE_GROUPS, TRADES, type TradeGroup, WORKER_SORTS, type WorkerSort } from '@jobs/contracts';
import { useRegionDistricts } from '@/features/region';
import { CLEAR_FILTERS, type WorkerFiltersValue, workersHref } from '../lib/query';
import WorkerFilterFields from './WorkerFilterFields';

const SEARCH_DELAY_MS = 450;

const GROUP_ICONS: Record<TradeGroup, React.ReactElement> = {
  OBRA: <ConstructionIcon />,
  ESPECIALIDAD: <HandymanIcon />,
  PROFESIONAL: <ApartmentIcon />,
};

type Props = { value: WorkerFiltersValue; total: number; children: React.ReactNode };

/**
 * Directorio de trabajadores: categorías arriba, filtros a un lado (cajón en el celular) y las tarjetas.
 * Cada cambio va a la URL; el control responde al instante y las tarjetas se atenúan mientras cargan.
 */
export default function WorkersBrowser({ value, total, children }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [filters, setFilters] = useOptimistic(value);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { region, items: districts } = useRegionDistricts();
  const regionCode = region?.provinceCode;

  // Texto de búsqueda: se escribe libre y va a la URL al dejar de escribir.
  const urlText = value.q ?? '';
  const [text, setText] = useState(urlText);
  const [syncedText, setSyncedText] = useState(urlText);
  const [sentText, setSentText] = useState(urlText);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // La URL cambió por fuera (Atrás, un link): el campo se actualiza, sin pisar lo que se sigue escribiendo.
  if (urlText !== syncedText) {
    setSyncedText(urlText);
    if (urlText !== sentText) {
      setSentText(urlText);
      setText(urlText);
    }
  }

  useEffect(() => () => clearTimeout(timer.current), []);
  // Next conserva la página oculta al navegar: al volver no debe quedar el cajón abierto.
  useLayoutEffect(() => () => setDrawerOpen(false), []);

  const navigate = (next: WorkerFiltersValue) => {
    clearTimeout(timer.current);
    setSentText(next.q ?? '');
    startTransition(() => {
      setFilters(next);
      router.push(workersHref(next), { scroll: false });
    });
  };
  /** Cambia filtros llevando también lo último que se escribió en la búsqueda. */
  const go = (next: Partial<WorkerFiltersValue>) => navigate({ ...filters, q: text.trim() || undefined, ...next });

  const search = (next: string, delay = SEARCH_DELAY_MS) => {
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => navigate({ ...filters, q: next.trim() || undefined }), delay);
  };

  const clear = () => {
    setText('');
    navigate({ ...filters, ...CLEAR_FILTERS });
  };

  // Eligió otra zona: mostrar esa provincia. Solo cuando CAMBIA (un link de otra provincia se respeta).
  const previousRegion = useRef(regionCode);
  useEffect(() => {
    if (previousRegion.current === regionCode) return;
    previousRegion.current = regionCode;
    if (regionCode) router.replace(workersHref({ ...value, province: regionCode, district: undefined }), { scroll: false });
  }, [regionCode, value, router]);

  const active: { key: string; label: string; remove: Partial<WorkerFiltersValue> }[] = [];
  if (filters.trade) active.push({ key: 'trade', label: TRADES.find((t) => t.slug === filters.trade)!.name, remove: { trade: undefined } });
  if (filters.district) {
    const name = districts.find((d) => d.code === filters.district)?.name;
    active.push({ key: 'district', label: name ?? 'Distrito', remove: { district: undefined } });
  }
  if (filters.years)
    active.push({ key: 'years', label: filters.years === 1 ? 'Desde 1 año' : `Desde ${filters.years} años`, remove: { years: undefined } });
  if (filters.tools) active.push({ key: 'tools', label: 'Herramientas propias', remove: { tools: undefined } });
  if (filters.photos) active.push({ key: 'photos', label: 'Con fotos de trabajos', remove: { photos: undefined } });
  if (filters.ad) active.push({ key: 'ad', label: 'Con aviso publicado', remove: { ad: undefined } });

  const fields = <WorkerFilterFields value={filters} onChange={go} />;

  return (
    <>
      <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <Tabs
          value={filters.group ?? 'ALL'}
          onChange={(_, group: TradeGroup | 'ALL') => go({ group: group === 'ALL' ? undefined : group, trade: undefined })}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          aria-label="Tipo de trabajador"
          sx={{ borderBottom: 1, borderColor: 'divider', '& .MuiTab-root': { minHeight: 60, textTransform: 'none', fontWeight: 600 } }}
        >
          <Tab value="ALL" icon={<GroupsIcon />} iconPosition="start" label="Todos" />
          {(Object.keys(TRADE_GROUPS) as TradeGroup[]).map((group) => (
            <Tab key={group} value={group} icon={GROUP_ICONS[group]} iconPosition="start" label={TRADE_GROUPS[group]} />
          ))}
        </Tabs>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ p: { xs: 1.5, sm: 2 } }}>
          <TextField
            size="small"
            value={text}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && search(text, 0)}
            placeholder="Busca por nombre, oficio o tarea: tarrajeo, mayólica, planos…"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
                endAdornment: text ? (
                  <IconButton size="small" edge="end" aria-label="Limpiar búsqueda" onClick={() => search('', 0)}>
                    <ClearIcon fontSize="small" />
                  </IconButton>
                ) : null,
              },
              htmlInput: { 'aria-label': 'Buscar trabajadores', maxLength: 60 },
            }}
          />
          <Badge badgeContent={active.length} color="primary" sx={{ display: { md: 'none' }, flexShrink: 0 }}>
            <Button fullWidth variant="outlined" color="secondary" startIcon={<TuneIcon />} onClick={() => setDrawerOpen(true)}>
              Filtros
            </Button>
          </Badge>
        </Stack>
        {/* Alto fijo: aparecer y desaparecer no mueve la página. */}
        <Box sx={{ height: 3 }}>{pending && <LinearProgress sx={{ height: 3 }} aria-label="Cargando trabajadores" />}</Box>
      </Paper>

      <Box
        sx={{
          mt: 3,
          display: 'grid',
          gap: 3,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '250px minmax(0, 1fr)' },
          alignItems: 'start',
        }}
      >
        <Paper
          component="aside"
          variant="outlined"
          aria-label="Filtros"
          sx={{
            display: { xs: 'none', md: 'block' },
            p: 2.5,
            borderRadius: 2,
            position: 'sticky',
            top: 88,
            maxHeight: 'calc(100vh - 104px)',
            overflowY: 'auto',
          }}
        >
          {fields}
        </Paper>

        <Box>
          <Stack
            direction="row"
            useFlexGap
            sx={{ mb: 2, gap: 1.5, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Typography sx={{ color: 'text.secondary' }} aria-live="polite">
              {total === 1 ? '1 persona' : `${total} personas`}
            </Typography>
            <TextField
              select
              fullWidth={false}
              size="small"
              label="Ordenar por"
              value={filters.sort}
              onChange={(e) => go({ sort: e.target.value as WorkerSort })}
              sx={{ minWidth: 210 }}
            >
              {Object.entries(WORKER_SORTS).map(([key, label]) => (
                <MenuItem key={key} value={key}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          {active.length > 0 && (
            <Stack direction="row" useFlexGap sx={{ mb: 2, gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
              {active.map((f) => (
                <Chip key={f.key} label={f.label} onDelete={() => go(f.remove)} />
              ))}
              <Button size="small" color="inherit" onClick={clear}>
                Limpiar todo
              </Button>
            </Stack>
          )}

          <Box sx={{ opacity: pending ? 0.55 : 1, transition: 'opacity .15s' }}>{children}</Box>
        </Box>
      </Box>

      <Drawer
        anchor="bottom"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        sx={{ display: { md: 'none' } }}
        slotProps={{ paper: { 'aria-label': 'Filtros', sx: { maxHeight: '85vh', borderTopLeftRadius: 16, borderTopRightRadius: 16 } } }}
      >
        <Box sx={{ p: 2.5, overflowY: 'auto' }}>{fields}</Box>
        <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
          <Button fullWidth size="large" variant="contained" disabled={pending} onClick={() => setDrawerOpen(false)}>
            {total === 1 ? 'Ver 1 persona' : `Ver ${total} personas`}
          </Button>
        </Box>
      </Drawer>
    </>
  );
}
