'use client';

import type { DistrictResponse, RegionResponse } from '@jobs/contracts';
import { createContext, createElement, useContext, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { locationsApi } from './api/locations.api';
import { REGION_COOKIE, REGION_SKIP_COOKIE } from './cookies';

// Zona elegida por el visitante (provincia). Se guarda en una cookie para que el servidor la lea
// y mande el HTML ya con la zona y sus distritos (sin skeletons ni textos que cambian al cargar).

const ONE_YEAR = 60 * 60 * 24 * 365;
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export type DistrictsEntry = { status: 'loading' | 'ready' | 'error'; items: DistrictResponse[] };

export type RegionInitialState = {
  region: RegionResponse | null;
  /** El visitante cerró el diálogo de bienvenida sin elegir: no volver a abrirlo solo. */
  dismissed: boolean;
  /** Distritos de la zona, si el servidor pudo traerlos. */
  districts: DistrictResponse[] | null;
};

type RegionState = {
  region: RegionResponse | null;
  dismissed: boolean;
  dialogOpen: boolean;
  districtsByProvince: Record<string, DistrictsEntry>;
};

type RegionActions = {
  setRegion: (region: RegionResponse) => void;
  openDialog: () => void;
  /** Cierra el diálogo; si no hay zona, cuenta como "ahora no". */
  closeDialog: () => void;
  /** Carga (una vez por provincia) los distritos de la API. */
  loadDistricts: (provinceCode: string) => Promise<void>;
};

export type RegionStore = RegionState & RegionActions;

const setCookie = (name: string, value: string, maxAge: number) => {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; samesite=lax`;
};

const createRegionStore = ({ region, dismissed, districts }: RegionInitialState) =>
  createStore<RegionStore>()((set, get) => ({
    region,
    dismissed,
    dialogOpen: false,
    districtsByProvince: region && districts ? { [region.provinceCode]: { status: 'ready', items: districts } } : {},

    setRegion: (next) => {
      setCookie(REGION_COOKIE, JSON.stringify(next), ONE_YEAR);
      set({ region: next, dialogOpen: false, dismissed: false });
    },
    openDialog: () => set({ dialogOpen: true }),
    closeDialog: () => {
      if (!get().region) setCookie(REGION_SKIP_COOKIE, '1', THIRTY_DAYS);
      set((s) => ({ dialogOpen: false, dismissed: s.region ? s.dismissed : true }));
    },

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
  }));

type RegionStoreApi = ReturnType<typeof createRegionStore>;

const RegionStoreContext = createContext<RegionStoreApi | undefined>(undefined);

export function RegionStoreProvider({ initial, children }: { initial: RegionInitialState; children: ReactNode }) {
  const [store] = useState(() => createRegionStore(initial));
  return createElement(RegionStoreContext, { value: store }, children);
}

export function useRegionStore<T>(selector: (state: RegionStore) => T): T {
  const store = useContext(RegionStoreContext);
  if (!store) throw new Error('useRegionStore debe usarse dentro de <RegionStoreProvider>');
  return useStore(store, selector);
}

const EMPTY: DistrictsEntry = { status: 'loading', items: [] };

/** Distritos de la zona elegida (se piden a la API si el servidor no los trajo). */
export function useRegionDistricts(): DistrictsEntry & { region: RegionResponse | null } {
  const region = useRegionStore((s) => s.region);
  const entry = useRegionStore((s) => (s.region ? s.districtsByProvince[s.region.provinceCode] : undefined));
  return { region, ...(entry ?? EMPTY) };
}
