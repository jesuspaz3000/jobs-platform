'use client';

import { useEffect } from 'react';
import { useRegionStore } from '../store';
import RegionDialog from './RegionDialog';

// Se monta una vez en el layout público:
//  1. En la primera visita (sin zona y sin haber dicho "ahora no") abre el diálogo de bienvenida.
//  2. Al cambiar de zona, carga sus distritos (la inicial ya viene del servidor).
export default function RegionGate() {
  const region = useRegionStore((s) => s.region);
  const loadDistricts = useRegionStore((s) => s.loadDistricts);
  const openDialog = useRegionStore((s) => s.openDialog);
  const shouldWelcome = useRegionStore((s) => !s.region && !s.dismissed);

  useEffect(() => {
    if (shouldWelcome) openDialog();
    // Solo al montar: después lo abre el visitante con el chip de zona.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (region) void loadDistricts(region.provinceCode);
  }, [region, loadDistricts]);

  return <RegionDialog />;
}
