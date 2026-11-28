import Box from '@mui/material/Box';
import SiteFooter from '@/components/layout/SiteFooter';
import SiteHeader from '@/components/layout/SiteHeader';
import { RegionGate } from '@/features/region';

// Layout de las páginas públicas y del área del usuario: barra superior + pie.
export default function PublicLayout({ children }: LayoutProps<'/'>) {
  return (
    <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <SiteHeader />
      <Box component="main" sx={{ flexGrow: 1 }}>
        {children}
      </Box>
      <SiteFooter />
      {/* Zona del visitante: diálogo de bienvenida en la primera visita. */}
      <RegionGate />
    </Box>
  );
}
