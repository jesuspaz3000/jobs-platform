import 'server-only';

import { cookies } from 'next/headers';
import type { DistrictResponse, SessionUser } from '@jobs/contracts';
import { getServerMe } from '@/features/auth/api/auth.server';
import { REGION_COOKIE, REGION_SKIP_COOKIE, parseRegionCookie } from '@/features/region/cookies';
import type { RegionInitialState } from '@/features/region';
import { getServerHttp } from '@/lib/http/server';

export type InitialState = { user: SessionUser | null; region: RegionInitialState };

/**
 * Lo que el servidor necesita saber para mandar el HTML final (sin skeletons):
 * el usuario de la sesión y la zona elegida con sus distritos. Si la API no responde,
 * se sigue como invitado / sin distritos: la página no se cae por eso.
 */
export async function getInitialState(): Promise<InitialState> {
  const cookieStore = await cookies();
  const region = parseRegionCookie(cookieStore.get(REGION_COOKIE)?.value);
  const dismissed = cookieStore.get(REGION_SKIP_COOKIE)?.value === '1';

  const [me, districts] = await Promise.all([
    getServerMe().catch((error: unknown) => {
      console.warn('No se pudo verificar la sesión', error);
      return null;
    }),
    region ? fetchDistricts(region.provinceCode) : Promise.resolve(null),
  ]);

  return { user: me?.user ?? null, region: { region, dismissed, districts } };
}

async function fetchDistricts(provinceCode: string): Promise<DistrictResponse[] | null> {
  try {
    const http = await getServerHttp();
    return await http.get<DistrictResponse[]>(`/locations/provinces/${provinceCode}/districts`);
  } catch {
    return null; // el cliente los vuelve a pedir
  }
}
