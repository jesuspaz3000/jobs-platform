import type { ReactNode } from 'react';
import { AuthStoreProvider } from '@/features/auth';
import { RegionStoreProvider } from '@/features/region';
import { UiStoreProvider } from '@/stores/UiStoreProvider';
import { getInitialState } from './initial-state.server';

// Providers de la app (stores de zustand). Server Component: lee la sesión y la zona del
// request y siembra los stores, así el primer HTML ya es el definitivo. Va dentro de <Suspense>.
export default async function AppProviders({ children }: { children: ReactNode }) {
  const { user, region } = await getInitialState();
  return (
    <UiStoreProvider>
      <AuthStoreProvider user={user}>
        <RegionStoreProvider initial={region}>{children}</RegionStoreProvider>
      </AuthStoreProvider>
    </UiStoreProvider>
  );
}
