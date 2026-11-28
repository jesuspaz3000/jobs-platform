'use client';

import { useEffect } from 'react';
import { useRegionStore } from '../store';
import RegionDialog from './RegionDialog';

// Se monta una vez en el layout público:
//  1. Lee la zona guardada en el navegador (después de hidratar, ver store.ts).
//  2. En la primera visita (sin zona y sin haber dicho "ahora no") abre el diálogo de bienvenida.
//  3. Con zona elegida, precarga sus distritos.
export default function RegionGate() {
  const region = useRegionStore((s) => s.region);
  const loadDistricts = useRegionStore((s) => s.loadDistricts);

  useEffect(() => {
    void Promise.resolve(useRegionStore.persist.rehydrate()).then(() => {
      const { region: saved, dismissed, markHydrated, openDialog } = useRegionStore.getState();
      markHydrated();
      if (!saved && !dismissed) openDialog();
    });
  }, []);

  useEffect(() => {
    if (region) void loadDistricts(region.provinceCode);
  }, [region, loadDistricts]);

  return <RegionDialog />;
}
