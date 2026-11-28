import type { ThemeOptions } from '@mui/material/styles';

// Overrides por componente: esquinas firmes (no muy redondeadas) y botones contundentes.
export const components: ThemeOptions['components'] = {
  MuiButton: {
    defaultProps: { disableElevation: true },
    styleOverrides: {
      root: { borderRadius: 6, paddingInline: 18 },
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
