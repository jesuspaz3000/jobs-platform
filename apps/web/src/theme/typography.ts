import type { ThemeOptions } from '@mui/material/styles';

// Las fuentes se cargan con next/font en app/layout.tsx y se exponen como variables CSS:
//  --font-body:    Barlow (texto)
//  --font-heading: Barlow Condensed (títulos, estilo señalética de obra)
const heading = 'var(--font-heading), "Arial Narrow", sans-serif';

export const typography: ThemeOptions['typography'] = {
  fontFamily: 'var(--font-body), system-ui, sans-serif',
  h1: { fontFamily: heading, fontWeight: 800, textTransform: 'uppercase', lineHeight: 1.02, letterSpacing: '-0.01em' },
  h2: { fontFamily: heading, fontWeight: 800, textTransform: 'uppercase', lineHeight: 1.05 },
  h3: { fontFamily: heading, fontWeight: 700, textTransform: 'uppercase', lineHeight: 1.1 },
  h4: { fontFamily: heading, fontWeight: 700, lineHeight: 1.15 },
  h5: { fontFamily: heading, fontWeight: 700 },
  h6: { fontFamily: heading, fontWeight: 700, letterSpacing: '0.01em' },
  overline: { fontWeight: 700, letterSpacing: '0.16em' },
  button: { fontWeight: 700, textTransform: 'none', letterSpacing: '0.01em' },
};
