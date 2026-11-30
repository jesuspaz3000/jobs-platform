'use client';

import { Fragment, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Con `cacheComponents`, Next mantiene vivas las páginas ya visitadas (React <Activity>) y su estado
 * se conserva al volver. Los componentes que copian datos del servidor en su estado (listas,
 * formularios de edición) mostrarían entonces la versión vieja: p. ej. un aviso recién editado.
 *
 * Este envoltorio los vuelve a montar en cada navegación NUEVA (link, push, replace), así arrancan
 * con lo que acaba de mandar el servidor. Con Atrás/Adelante del navegador se conserva el estado.
 * Ver `router.bfcacheId` en la documentación de Next.
 */
export default function FreshOnNavigation({ children }: { children: ReactNode }) {
  const { bfcacheId } = useRouter();
  return <Fragment key={bfcacheId}>{children}</Fragment>;
}
