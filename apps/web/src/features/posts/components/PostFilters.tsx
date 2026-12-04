'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import PlaceIcon from '@mui/icons-material/Place';
import { TRADES } from '@jobs/contracts';
import { useRegionDistricts, useRegionStore } from '@/features/region';
import { type PostFiltersValue, postsHref } from '../lib/query';

/**
 * Filtros del listado: oficio y distrito (de la zona elegida). Cada cambio va a la URL,
 * así el link se puede compartir y "atrás" funciona. Si cambia la zona, el listado la sigue.
 */
export default function PostFilters({ value }: { value: PostFiltersValue }) {
  const router = useRouter();
  const openRegion = useRegionStore((s) => s.openDialog);
  const { region, items: districts } = useRegionDistricts();
  const regionCode = region?.provinceCode;

  const go = (next: Partial<PostFiltersValue>) => router.push(postsHref({ ...value, ...next }), { scroll: false });

  // Eligió otra zona en el diálogo: mostrar los avisos de esa provincia (sin el distrito anterior).
  // Solo cuando la zona CAMBIA: un link compartido de otra provincia se respeta al abrirlo.
  const previousRegion = useRef(regionCode);
  useEffect(() => {
    if (previousRegion.current === regionCode) return;
    previousRegion.current = regionCode;
    if (regionCode) router.replace(postsHref({ ...value, province: regionCode, district: undefined }), { scroll: false });
  }, [regionCode, value, router]);

  const hasFilters = !!(value.trade || value.district);

  return (
    <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ alignItems: { md: 'center' } }}>
        <TextField select size="small" label="Oficio" value={value.trade ?? ''} onChange={(e) => go({ trade: (e.target.value || undefined) as PostFiltersValue['trade'] })}>
          <MenuItem value="">Todos los oficios</MenuItem>
          {TRADES.map((t) => (
            <MenuItem key={t.slug} value={t.slug}>
              {t.name}
            </MenuItem>
          ))}
        </TextField>

        {region ? (
          <TextField
            select
            size="small"
            label="Distrito"
            value={districts.some((d) => d.code === value.district) ? value.district : ''}
            onChange={(e) => go({ district: e.target.value || undefined, province: regionCode })}
          >
            <MenuItem value="">Todo {region.provinceName}</MenuItem>
            {districts.map((d) => (
              <MenuItem key={d.code} value={d.code}>
                {d.name}
              </MenuItem>
            ))}
          </TextField>
        ) : (
          <Button variant="outlined" color="secondary" startIcon={<PlaceIcon />} onClick={openRegion} sx={{ flexShrink: 0 }}>
            Elegir mi zona
          </Button>
        )}

        {hasFilters && (
          <Button color="inherit" onClick={() => go({ trade: undefined, district: undefined })} sx={{ flexShrink: 0 }}>
            Limpiar
          </Button>
        )}
      </Stack>
    </Paper>
  );
}
