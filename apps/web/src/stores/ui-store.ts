import { createStore } from 'zustand/vanilla';

// Estado de UI global (solo cliente). Los filtros del listado viven en la URL, no aquí.
export type UiState = {
  /** Menú móvil abierto (navbar de la landing / sidebar del panel admin). */
  mobileNavOpen: boolean;
  /**
   * Notificación global ("Aviso publicado"): la muestra el layout, así sobrevive a una navegación
   * (ej. publicar un aviso y volver al listado).
   */
  notice: Notice | null;
};

export type Notice = { id: number; message: string; severity: 'success' | 'error' | 'info' };

export type UiActions = {
  setMobileNavOpen: (open: boolean) => void;
  toggleMobileNav: () => void;
  /** Muestra un aviso arriba al centro (éxito por defecto). */
  notify: (message: string, severity?: Notice['severity']) => void;
  clearNotice: () => void;
};

export type UiStore = UiState & UiActions;

export const defaultUiState: UiState = {
  mobileNavOpen: false,
  notice: null,
};

let noticeCounter = 0;

// Fábrica: se crea un store por árbol de React (nunca un store global en el servidor).
export const createUiStore = (initState: UiState = defaultUiState) =>
  createStore<UiStore>()((set) => ({
    ...initState,
    setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
    toggleMobileNav: () => set((state) => ({ mobileNavOpen: !state.mobileNavOpen })),
    // Un id por aviso: el mismo mensaje dos veces seguidas vuelve a mostrarse y reinicia el tiempo.
    notify: (message, severity = 'success') => set({ notice: { id: ++noticeCounter, message, severity } }),
    clearNotice: () => set({ notice: null }),
  }));
