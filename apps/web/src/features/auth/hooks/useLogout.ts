'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { routes } from '@/config/routes';
import { authApi } from '../api/auth.api';
import { useAuthStore } from '../store';

/** Cierra la sesión y vuelve a la landing. Si la API falla igual se limpia el estado local. */
export function useLogout() {
  const router = useRouter();
  const clear = useAuthStore((s) => s.clear);
  const [loggingOut, setLoggingOut] = useState(false);

  const logout = async () => {
    setLoggingOut(true);
    try {
      await authApi.logout();
    } catch {
      // Sesión ya vencida o API caída: igual se cierra en el navegador.
    }
    clear();
    router.replace(routes.home);
    router.refresh();
    setLoggingOut(false);
  };

  return { logout, loggingOut };
}
