// Feature region: zona (departamento -> provincia) elegida por el visitante.
export { default as RegionChip } from './components/RegionChip';
export { default as RegionDialog } from './components/RegionDialog';
export { default as RegionGate } from './components/RegionGate';
export { RegionStoreProvider, useRegionDistricts, useRegionStore, type RegionInitialState } from './store';
export { REGION_COOKIE, REGION_SKIP_COOKIE } from './cookies';
export { locationsApi } from './api/locations.api';
