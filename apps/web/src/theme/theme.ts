'use client';

import { createTheme } from '@mui/material/styles';
import { components } from './components';
import { darkPalette, lightPalette } from './palette';
import { typography } from './typography';

// Tema MUI v9 con variables CSS y modo claro/oscuro. El modo se aplica con una clase en <html>
// (InitColorSchemeScript en app/layout.tsx la pone antes de hidratar: sin parpadeo).
// Por defecto sigue la preferencia del sistema; el usuario puede cambiarla (ColorModeToggle).
const theme = createTheme({
  cssVariables: {
    colorSchemeSelector: 'class',
  },
  colorSchemes: {
    light: { palette: lightPalette },
    dark: { palette: darkPalette },
  },
  typography,
  components,
  shape: { borderRadius: 8 },
});

export default theme;
