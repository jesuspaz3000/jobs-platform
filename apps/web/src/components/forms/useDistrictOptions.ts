'use client';

import { useRegionDistricts } from '@/features/region';

/**
 * Distritos para elegir: los de la zona elegida y, si lo que se edita ya tiene uno de otra provincia,
 * también ese (para no perderlo al editar).
 */
export function useDistrictOptions(current: { code: string | null; name: string | null }) {
  const { region, items, status } = useRegionDistricts();
  const options = items.map((d) => ({ code: d.code, name: d.name }));
  if (current.code && current.name && !options.some((o) => o.code === current.code)) {
    options.unshift({ code: current.code, name: current.name });
  }
  return { region, options, loading: !!region && status === 'loading' };
}
