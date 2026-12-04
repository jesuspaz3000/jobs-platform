'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import SearchIcon from '@mui/icons-material/Search';
import { TRADES } from '@jobs/contracts';
import { routes } from '@/config/routes';
import { useRegionDistricts } from '@/features/region';

// Buscador rápido del hero: arma la URL de /workers o /jobs con los filtros
// (?trade=&province=&district=). Los distritos son los de la zona elegida.
export default function QuickSearch() {
  const router = useRouter();
  const { region, items: districts } = useRegionDistricts();
  const [target, setTarget] = useState<'workers' | 'jobs'>('workers');
  const [trade, setTrade] = useState('');
  const [selectedDistrict, setDistrict] = useState('');
  // Si cambia la zona, un distrito de la zona anterior deja de ser válido.
  const district = districts.some((d) => d.code === selectedDistrict) ? selectedDistrict : '';

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (trade) params.set('trade', trade);
    if (region) params.set('province', region.provinceCode);
    if (district) params.set('district', district);
    const query = params.toString();
    const base = target === 'workers' ? routes.workers : routes.posts;
    router.push(query ? `${base}?${query}` : base);
  };

  return (
    <Paper component="form" onSubmit={handleSubmit} elevation={0} sx={{ p: 1.5, borderRadius: 2 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
        <TextField select size="small" label="Busco" value={target} onChange={(e) => setTarget(e.target.value as typeof target)}>
          <MenuItem value="workers">Trabajadores</MenuItem>
          <MenuItem value="jobs">Trabajo</MenuItem>
        </TextField>
        <TextField select size="small" label="Oficio" value={trade} onChange={(e) => setTrade(e.target.value)}>
          <MenuItem value="">Todos los oficios</MenuItem>
          {TRADES.map((t) => (
            <MenuItem key={t.slug} value={t.slug}>
              {t.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label={region ? 'Distrito' : 'Distrito (elige tu zona)'}
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          disabled={!region}
        >
          <MenuItem value="">{region ? `Todo ${region.provinceName}` : 'Todos'}</MenuItem>
          {districts.map((d) => (
            <MenuItem key={d.code} value={d.code}>
              {d.name}
            </MenuItem>
          ))}
        </TextField>
        <Button type="submit" variant="contained" color="secondary" startIcon={<SearchIcon />} sx={{ px: 4, flexShrink: 0 }}>
          Buscar
        </Button>
      </Stack>
    </Paper>
  );
}
