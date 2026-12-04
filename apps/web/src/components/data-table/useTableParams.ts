'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

/** page/pageSize/q y cualquier filtro propio de la tabla (ej. status). */
type TableParams = Record<string, string | number | undefined>;

/**
 * Estado de una tabla en la URL: se puede recargar, compartir y volver con "Atrás".
 * - 'push' (página, tamaño, filtro): "Atrás" vuelve al estado anterior de la tabla.
 * - 'replace' (escribir en el buscador): no llena el historial con cada palabra.
 * La navegación va en una transición: la tabla actual sigue visible mientras llega la nueva.
 */
export function useTableParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const setParams = (changes: TableParams, history: 'push' | 'replace' = 'push') => {
    // La URL de este momento y no la del render: la búsqueda se envía con espera y puede haber cambiado un filtro.
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      // Los valores por defecto no ensucian la URL.
      if (value === undefined || value === '' || (key === 'page' && value === 1)) params.delete(key);
      else params.set(key, String(value));
    }
    const query = params.toString();
    const url = query ? `${pathname}?${query}` : pathname;
    startTransition(() => router[history](url, { scroll: false }));
  };

  return { setParams, isPending, current: (key: string) => searchParams.get(key) ?? '' };
}
