'use client';

import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import PlaceIcon from '@mui/icons-material/Place';
import { MIN_YEARS_OPTIONS, TRADE_GROUPS, TRADES, type TradeGroup, type TradeSlug } from '@jobs/contracts';
import { useRegionDistricts, useRegionStore } from '@/features/region';
import type { WorkerFiltersValue } from '../lib/query';

type Props = { value: WorkerFiltersValue; onChange: (next: Partial<WorkerFiltersValue>) => void };

function Title({ children }: { children: React.ReactNode }) {
  return <Typography sx={{ fontWeight: 700, mb: 1 }}>{children}</Typography>;
}

/** Filtros del directorio (panel lateral o cajón del celular). */
export default function WorkerFilterFields({ value, onChange }: Props) {
  const openRegion = useRegionStore((s) => s.openDialog);
  const { region, items: districts } = useRegionDistricts();
  const groups = value.group ? [value.group] : (Object.keys(TRADE_GROUPS) as TradeGroup[]);
  // Un link editado a mano puede traer un oficio de otra categoría: el campo igual lo muestra.
  const options = groups.flatMap((group) => [
    <ListSubheader key={group}>{TRADE_GROUPS[group]}</ListSubheader>,
    ...TRADES.filter((t) => t.group === group).map((t) => (
      <MenuItem key={t.slug} value={t.slug}>
        {t.name}
      </MenuItem>
    )),
  ]);

  return (
    <Stack spacing={3}>
      <div>
        <Title>Oficio</Title>
        <TextField
          select
          size="small"
          value={value.trade ?? ''}
          onChange={(e) => {
            const trade = (e.target.value || undefined) as TradeSlug | undefined;
            onChange({ trade });
          }}
          slotProps={{
            select: { displayEmpty: true, MenuProps: { slotProps: { paper: { sx: { maxHeight: 380 } } } } },
            htmlInput: { 'aria-label': 'Oficio' },
          }}
        >
          <MenuItem value="">Todos los oficios</MenuItem>
          {options}
        </TextField>
      </div>

      <div>
        <Title>Dónde trabaja</Title>
        {region ? (
          <TextField
            select
            size="small"
            value={districts.some((d) => d.code === value.district) ? value.district : ''}
            onChange={(e) => onChange({ district: e.target.value || undefined, province: region.provinceCode })}
            slotProps={{ select: { displayEmpty: true }, htmlInput: { 'aria-label': 'Distrito' } }}
          >
            <MenuItem value="">Todo {region.provinceName}</MenuItem>
            {districts.map((d) => (
              <MenuItem key={d.code} value={d.code}>
                {d.name}
              </MenuItem>
            ))}
          </TextField>
        ) : (
          <Button fullWidth variant="outlined" color="secondary" startIcon={<PlaceIcon />} onClick={openRegion}>
            Elegir mi zona
          </Button>
        )}
      </div>

      <div>
        <Title>Experiencia</Title>
        <RadioGroup
          aria-label="Experiencia"
          value={String(value.years ?? '')}
          onChange={(_, years) => onChange({ years: years ? Number(years) : undefined })}
        >
          <FormControlLabel value="" control={<Radio size="small" />} label="Cualquiera" />
          {MIN_YEARS_OPTIONS.map((years) => (
            <FormControlLabel
              key={years}
              value={String(years)}
              control={<Radio size="small" />}
              label={years === 1 ? 'Desde 1 año' : `Desde ${years} años`}
            />
          ))}
        </RadioGroup>
      </div>

      <div>
        <Title>Además</Title>
        <Stack>
          <FormControlLabel
            control={<Checkbox size="small" checked={!!value.tools} onChange={(e) => onChange({ tools: e.target.checked || undefined })} />}
            label="Herramientas propias"
          />
          <FormControlLabel
            control={
              <Checkbox size="small" checked={!!value.photos} onChange={(e) => onChange({ photos: e.target.checked || undefined })} />
            }
            label="Con fotos de trabajos"
          />
          <FormControlLabel
            control={<Checkbox size="small" checked={!!value.ad} onChange={(e) => onChange({ ad: e.target.checked || undefined })} />}
            label="Con aviso publicado"
          />
        </Stack>
      </div>
    </Stack>
  );
}
