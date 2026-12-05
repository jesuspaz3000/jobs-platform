import { Suspense } from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { OverviewPanel } from '@/features/admin-dashboard';
import { getOverview } from '@/features/admin-dashboard/api/overview.server';
import { getServerMe } from '@/features/auth/api/auth.server';

/** "Buenos días" / "Buenas tardes" / "Buenas noches" según la hora de Perú. */
function greetingFor(date: Date) {
  const hour = Number(date.toLocaleString('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'America/Lima' }));
  if (hour >= 5 && hour < 12) return 'Buenos días';
  if (hour >= 12 && hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

// Datos por request (sesión y cifras al momento): dentro de <Suspense> para no bloquear la navegación.
async function OverviewContent() {
  const [me, data] = await Promise.all([getServerMe(), getOverview()]);
  // El layout ya verificó la sesión y el rol.
  if (!me) return null;
  return <OverviewPanel user={me.user} greeting={greetingFor(new Date())} data={data} />;
}

export default function AdminHomePage() {
  return (
    <Suspense
      fallback={
        <Box sx={{ py: 12, display: 'grid', placeItems: 'center' }}>
          <CircularProgress aria-label="Cargando resumen" />
        </Box>
      }
    >
      <OverviewContent />
    </Suspense>
  );
}
