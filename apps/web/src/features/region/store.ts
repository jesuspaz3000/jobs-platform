'use client';

import type { DistrictResponse, RegionResponse } from '@jobs/contracts';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { locationsApi } from './api/locations.api';

// Zona elegida por el visitante (provincia). Se guarda en el navegador (localStorage) y en una
// cookie (`chambapro_region`) para que, más adelante, el servidor pueda filtrar avisos por zona.
// skipHydration: el servidor y el primer render del cliente parten SIN zona (mismo HTML, sin
// error de hidratación); RegionGate rehidrata desde localStorage después de montar.

export const REGION_COOKIE = 'chambapro_region';
const ONE_YEAR = 60 * 60 * 24 * 365;

type DistrictsEntry = { status: 'loading' | 'ready' | 'error'; items: DistrictResponse[] };

type RegionState = {
  region: RegionResponse | null;
  /** El visitante cerró el diálogo de bienvenida sin elegir: no volver a abrirlo solo. */
  dismissed: boolean;
  /** Ya se leyó localStorage (antes de esto no se sabe si hay zona guardada). */
  hydrated: boolean;
  dialogOpen: boolean;
  districtsByProvince: Record<string, DistrictsEntry>;
};

type RegionActions = {
  setRegion: (region: RegionResponse) => void;
  openDialog: () => void;
  /** Cierra el diálogo; si no hay zona, cuenta como "ahora no". */
  closeDialog: () => void;
  markHydrated: () => void;
  /** Carga (una vez por provincia) los distritos de la API. */
  loadDistricts: (provinceCode: string) => Promise<void>;
};

export const useRegionStore = create<RegionState & RegionActions>()(
  persist(
    (set, get) => ({
      region: null,
      dismissed: false,
      hydrated: false,
      dialogOpen: false,
      districtsByProvince: {},

      setRegion: (region) => {
        document.cookie = `${REGION_COOKIE}=${region.provinceCode}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
        set({ region, dialogOpen: false, dismissed: false });
      },
      openDialog: () => set({ dialogOpen: true }),
      closeDialog: () => set((s) => ({ dialogOpen: false, dismissed: s.region ? s.dismissed : true })),
      markHydrated: () => set({ hydrated: true }),

      loadDistricts: async (provinceCode) => {
        const current = get().districtsByProvince[provinceCode];
        if (current && current.status !== 'error') return;
        const put = (entry: DistrictsEntry) =>
          set((s) => ({ districtsByProvince: { ...s.districtsByProvince, [provinceCode]: entry } }));
        put({ status: 'loading', items: [] });
        try {
          put({ status: 'ready', items: await locationsApi.districts(provinceCode) });
        } catch {
          put({ status: 'error', items: [] });
        }
      },
    }),
    {
      name: 'chambapro-region',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ region: s.region, dismissed: s.dismissed }),
      skipHydration: true,
    },
  ),
);

const EMPTY: DistrictsEntry = { status: 'loading', items: [] };

/** Distritos de la zona elegida (se piden a la API la primera vez). */
export function useRegionDistricts(): DistrictsEntry & { region: RegionResponse | null } {
  const region = useRegionStore((s) => s.region);
  const entry = useRegionStore((s) => (s.region ? s.districtsByProvince[s.region.provinceCode] : undefined));
  return { region, ...(entry ?? EMPTY) };
}
