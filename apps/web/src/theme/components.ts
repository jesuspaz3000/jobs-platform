import type { ThemeOptions } from '@mui/material/styles';

// Overrides por componente: esquinas firmes (no muy redondeadas) y botones contundentes.
export const components: ThemeOptions['components'] = {
  // Barras de scroll finas y discretas, con el color del texto (sirven en modo claro y oscuro);
  // al arrastrarlas se ponen amarillas, como el resto de los elementos activos.
  MuiCssBaseline: {
    styleOverrides: (theme) => {
      const thumb = (alpha: number) => `rgba(${theme.vars?.palette.text.primaryChannel} / ${alpha})`;
      return {
        // Chrome, Edge, Safari: barra con bordes redondeados y separada del borde.
        '*::-webkit-scrollbar': { width: 10, height: 10 },
        '*::-webkit-scrollbar-track': { background: 'transparent' },
        '*::-webkit-scrollbar-corner': { background: 'transparent' },
        '*::-webkit-scrollbar-thumb': {
          backgroundColor: thumb(0.22),
          borderRadius: 10,
          border: '2px solid transparent',
          backgroundClip: 'padding-box',
        },
        '*::-webkit-scrollbar-thumb:hover': { backgroundColor: thumb(0.38) },
        '*::-webkit-scrollbar-thumb:active': { backgroundColor: theme.vars?.palette.primary.main },
        '*::-webkit-scrollbar-button': { display: 'none' },
        // Firefox (no tiene los selectores de arriba).
        '@supports not selector(::-webkit-scrollbar)': {
          '*': { scrollbarWidth: 'thin', scrollbarColor: `${thumb(0.3)} transparent` },
        },
      };
    },
  },
  MuiButton: {
    defaultProps: { disableElevation: true },
    styleOverrides: {
      root: {
        borderRadius: 6,
        paddingInline: 18,
        // Al deshabilitarse cambia de golpe: animar fondo y texto a la vez parpadea (a medio camino se confunden).
        '&.Mui-disabled': { transition: 'none' },
      },
      sizeLarge: { paddingBlock: 12, paddingInline: 26, fontSize: '1rem' },
    },
  },
  MuiPaper: {
    styleOverrides: { rounded: { borderRadius: 10 } },
  },
  MuiCard: {
    defaultProps: { variant: 'outlined' },
  },
  MuiChip: {
    styleOverrides: { root: { fontWeight: 600 } },
  },
  MuiTextField: {
    defaultProps: { fullWidth: true },
  },
  MuiAppBar: {
    defaultProps: { elevation: 0, color: 'inherit' },
  },
};
