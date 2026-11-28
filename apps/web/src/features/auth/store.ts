'use client';

import type { SessionUser } from '@jobs/contracts';
import { createContext, createElement, useContext, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

// Sesión en el navegador. El servidor ya sabe si hay sesión (lee la cookie en el layout raíz,
// ver session/initial-state.server.ts) y siembra este store: el primer HTML sale con el usuario
// o con "Ingresar", sin estados de carga ni saltos.

export type AuthStatus = 'authenticated' | 'anonymous';

type AuthState = {
  status: AuthStatus;
  user: SessionUser | null;
};

type AuthActions = {
  setUser: (user: SessionUser) => void;
  clear: () => void;
};

export type AuthStore = AuthState & AuthActions;

// Fábrica: un store por árbol de React (nunca global en el servidor, se mezclarían usuarios).
const createAuthStore = (user: SessionUser | null) =>
  createStore<AuthStore>()((set) => ({
    status: user ? 'authenticated' : 'anonymous',
    user,
    setUser: (next) => set({ status: 'authenticated', user: next }),
    clear: () => set({ status: 'anonymous', user: null }),
  }));

type AuthStoreApi = ReturnType<typeof createAuthStore>;

const AuthStoreContext = createContext<AuthStoreApi | undefined>(undefined);

export function AuthStoreProvider({ user, children }: { user: SessionUser | null; children: ReactNode }) {
  // Solo el valor inicial: después manda el cliente (login, logout).
  const [store] = useState(() => createAuthStore(user));
  return createElement(AuthStoreContext, { value: store }, children);
}

export function useAuthStore(): AuthStore;
export function useAuthStore<T>(selector: (state: AuthStore) => T): T;
export function useAuthStore<T>(selector?: (state: AuthStore) => T) {
  const store = useContext(AuthStoreContext);
  if (!store) throw new Error('useAuthStore debe usarse dentro de <AuthStoreProvider>');
  return useStore(store, selector ?? ((s: AuthStore) => s as T));
}
