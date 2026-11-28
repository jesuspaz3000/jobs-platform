'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import SearchIcon from '@mui/icons-material/Search';
import { CAMANA_DISTRICTS, TRADES } from '@jobs/contracts';
import { routes } from '@/config/routes';

// Buscador rápido del hero: arma la URL del listado con los filtros (?oficio=&distrito=).
export default function QuickSearch() {
  const router = useRouter();
  const [trade, setTrade] = useState('');
  const [district, setDistrict] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (trade) params.set('oficio', trade);
    if (district) params.set('distrito', district);
    const query = params.toString();
    router.push(query ? `${routes.posts}?${query}` : routes.posts);
  };

  return (
    <Paper component="form" onSubmit={handleSubmit} elevation={0} sx={{ p: 1.5, borderRadius: 2 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
        <TextField select size="small" label="Oficio" value={trade} onChange={(e) => setTrade(e.target.value)}>
          <MenuItem value="">Todos los oficios</MenuItem>
          {TRADES.map((t) => (
            <MenuItem key={t.slug} value={t.slug}>
              {t.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField select size="small" label="Distrito" value={district} onChange={(e) => setDistrict(e.target.value)}>
          <MenuItem value="">Toda la provincia</MenuItem>
          {CAMANA_DISTRICTS.map((d) => (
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
