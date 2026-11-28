import type { PaletteOptions } from '@mui/material/styles';

// Paleta inspirada en obra: amarillo de seguridad (casco, maquinaria), acero/asfalto,
// naranja de señalización y fondo cálido tipo concreto.
// `brand` son colores FIJOS (no cambian con el modo): se usan en secciones que siempre son
// oscuras (hero, distritos, pie) o siempre amarillas (llamado final).
export const brand = {
  safetyYellow: '#F5B301',
  safetyYellowDark: '#C98F00',
  steel: '#1F2A33',
  steelLight: '#37474F',
  asphalt: '#14191E',
  signalOrange: '#E8590C',
  concrete: '#F6F3EC',
  concreteDark: '#E7E1D4',
} as const;

const primary = { main: brand.safetyYellow, dark: brand.safetyYellowDark, contrastText: brand.asphalt };

export const lightPalette: PaletteOptions = {
  primary,
  secondary: { main: brand.steel, light: brand.steelLight, contrastText: '#FFFFFF' },
  warning: { main: brand.signalOrange },
  background: { default: brand.concrete, paper: '#FFFFFF' },
  text: { primary: '#1A2128', secondary: '#55606A' },
  divider: brand.concreteDark,
};

// Modo oscuro: asfalto de noche. El "secundario" se aclara para que botones y bordes
// sigan contrastando sobre fondos oscuros.
export const darkPalette: PaletteOptions = {
  primary,
  secondary: { main: '#CFD8DC', light: '#ECEFF1', contrastText: brand.asphalt },
  warning: { main: '#FF7A33' },
  background: { default: '#0E1317', paper: '#171F25' },
  text: { primary: '#ECEFF1', secondary: '#A3AEB6' },
  divider: 'rgba(255, 255, 255, 0.12)',
};
