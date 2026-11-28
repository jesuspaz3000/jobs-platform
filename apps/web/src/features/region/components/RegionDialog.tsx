'use client';

import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import type { DepartmentResponse, NearestRegionResponse, ProvinceResponse, RegionResponse } from '@jobs/contracts';
import HazardStripe from '@/components/ui/HazardStripe';
import { APP_NAME } from '@/config/site';
import { locationsApi } from '../api/locations.api';
import { useRegionStore } from '../store';

type GeoState =
  | { status: 'idle' }
  | { status: 'locating' }
  | { status: 'error'; message: string }
  | { status: 'outside'; result: NonNullable<NearestRegionResponse> };

const GEO_ERRORS: Record<number, string> = {
  1: 'No diste permiso para usar tu ubicación. Elige tu zona en la lista.',
  2: 'No pudimos obtener tu ubicación. Elige tu zona en la lista.',
  3: 'Tu ubicación tardó demasiado. Inténtalo de nuevo o elige en la lista.',
};

// Diálogo "¿Dónde buscas chamba o personal?": primera visita y al tocar el chip de zona.
// No bloquea la landing: se puede cerrar ("Ahora no") y elegir después.
export default function RegionDialog() {
  const open = useRegionStore((s) => s.dialogOpen);
  const current = useRegionStore((s) => s.region);
  const setRegion = useRegionStore((s) => s.setRegion);
  const closeDialog = useRegionStore((s) => s.closeDialog);

  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [provinces, setProvinces] = useState<ProvinceResponse[]>([]);
  const [departmentCode, setDepartmentCode] = useState('');
  const [provinceCode, setProvinceCode] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [geo, setGeo] = useState<GeoState>({ status: 'idle' });

  // Al abrir: carga los departamentos habilitados y parte de la zona actual (si hay).
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    locationsApi
      .departments()
      .then((items) => {
        if (cancelled) return;
        setLoadError(false);
        setDepartments(items);
        setDepartmentCode(current?.departmentCode ?? (items.length === 1 ? items[0].code : ''));
      })
      .catch(() => !cancelled && setLoadError(true));
    return () => {
      cancelled = true;
    };
  }, [open, current]);

  // Al cambiar de departamento: carga sus provincias (si hay una sola, se elige sola).
  useEffect(() => {
    if (!departmentCode) return;
    let cancelled = false;
    locationsApi
      .provinces(departmentCode)
      .then((items) => {
        if (cancelled) return;
        setProvinces(items);
        setProvinceCode((prev) =>
          items.some((p) => p.code === prev) ? prev : (current?.provinceCode ?? (items.length === 1 ? items[0].code : '')),
        );
      })
      .catch(() => !cancelled && setLoadError(true));
    return () => {
      cancelled = true;
    };
  }, [departmentCode, current]);

  const handleClose = () => {
    setGeo({ status: 'idle' });
    closeDialog();
  };

  const choose = (region: RegionResponse) => {
    setGeo({ status: 'idle' });
    setRegion(region);
  };

  const handleUseLocation = () => {
    if (!('geolocation' in navigator)) {
      setGeo({ status: 'error', message: 'Tu navegador no permite usar la ubicación. Elige tu zona en la lista.' });
      return;
    }
    setGeo({ status: 'locating' });
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const result = await locationsApi.nearest(coords.latitude, coords.longitude);
          if (!result) {
            setGeo({ status: 'error', message: 'Aún no hay zonas habilitadas. Vuelve pronto.' });
          } else if (result.withinCoverage) {
            choose(result.region);
          } else {
            setGeo({ status: 'outside', result });
          }
        } catch {
          setGeo({ status: 'error', message: 'No pudimos consultar tu zona. Elige en la lista.' });
        }
      },
      (error) => setGeo({ status: 'error', message: GEO_ERRORS[error.code] ?? GEO_ERRORS[2] }),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  };

  const handleConfirm = () => {
    const department = departments.find((d) => d.code === departmentCode);
    const province = provinces.find((p) => p.code === provinceCode);
    if (!department || !province) return;
    choose({
      provinceCode: province.code,
      provinceName: province.name,
      departmentCode: department.code,
      departmentName: department.name,
    });
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs" aria-labelledby="region-dialog-title">
      <HazardStripe height={8} />
      <DialogContent sx={{ pt: 3 }}>
        <Typography variant="overline" sx={{ color: 'warning.main' }}>
          Bienvenido a {APP_NAME}
        </Typography>
        <Typography id="region-dialog-title" variant="h4" component="h2" sx={{ lineHeight: 1.1 }}>
          ¿Dónde buscas chamba o personal?
        </Typography>
        <Typography sx={{ mt: 1, color: 'text.secondary' }}>
          Te mostramos los avisos y distritos de tu zona. Puedes cambiarla cuando quieras.
        </Typography>

        <Button
          fullWidth
          size="large"
          variant="contained"
          onClick={handleUseLocation}
          disabled={geo.status === 'locating'}
          startIcon={geo.status === 'locating' ? <CircularProgress size={18} color="inherit" /> : <MyLocationIcon />}
          sx={{ mt: 3 }}
        >
          {geo.status === 'locating' ? 'Buscando tu zona…' : 'Usar mi ubicación actual'}
        </Button>
        <Typography variant="caption" component="p" sx={{ mt: 0.75, color: 'text.secondary', textAlign: 'center' }}>
          Solo la usamos para sugerirte la zona más cercana; no la guardamos.
        </Typography>

        {geo.status === 'error' && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            {geo.message}
          </Alert>
        )}
        {geo.status === 'outside' && (
          <Alert
            severity="info"
            sx={{ mt: 2 }}
            action={
              <Button color="inherit" size="small" onClick={() => choose(geo.result.region)}>
                Ver
              </Button>
            }
          >
            Aún no llegamos a tu zona. La más cercana es {geo.result.region.provinceName},{' '}
            {geo.result.region.departmentName} (a {geo.result.distanceKm} km).
          </Alert>
        )}

        <Divider sx={{ my: 3, color: 'text.secondary', typography: 'body2' }}>o elige tu zona</Divider>

        {loadError ? (
          <Alert severity="error">No se pudieron cargar las zonas. Revisa tu conexión e inténtalo de nuevo.</Alert>
        ) : (
          <Stack spacing={2}>
            <TextField
              select
              label="Departamento"
              value={departments.length ? departmentCode : ''}
              onChange={(e) => {
                setDepartmentCode(e.target.value);
                setProvinceCode('');
              }}
            >
              {departments.map((d) => (
                <MenuItem key={d.code} value={d.code}>
                  {d.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Provincia"
              value={provinces.length ? provinceCode : ''}
              onChange={(e) => setProvinceCode(e.target.value)}
              disabled={!departmentCode}
            >
              {provinces.map((p) => (
                <MenuItem key={p.code} value={p.code}>
                  {p.name}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        )}
        <Box sx={{ mt: 2 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Estamos empezando por algunas provincias y pronto llegaremos a más.
          </Typography>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button color="inherit" onClick={handleClose}>
          {current ? 'Cancelar' : 'Ahora no'}
        </Button>
        <Button variant="contained" color="secondary" onClick={handleConfirm} disabled={!provinceCode}>
          Ver mi zona
        </Button>
      </DialogActions>
    </Dialog>
  );
}
