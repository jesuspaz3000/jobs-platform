'use client';

import { useState } from 'react';
import { type MyProfileResponse, mediaPath } from '@jobs/contracts';
import { useAuthStore } from '@/features/auth';

/**
 * Perfil propio en edición. `apply` reemplaza el perfil y sincroniza la sesión
 * (nombre y foto también se ven en el header).
 */
export function useOwnProfile(initial: MyProfileResponse) {
  const [profile, setProfile] = useState(initial);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const apply = (next: MyProfileResponse) => {
    setProfile(next);
    if (user) {
      setUser({
        ...user,
        firstName: next.firstName,
        lastName: next.lastName,
        avatarUrl: next.avatar ? mediaPath(next.avatar.id) : null,
        districtUbigeo: next.districtUbigeo,
      });
    }
  };

  return [profile, apply] as const;
}
