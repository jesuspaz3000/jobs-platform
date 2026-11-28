import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import CampaignIcon from '@mui/icons-material/Campaign';
import EngineeringIcon from '@mui/icons-material/Engineering';
import FlagIcon from '@mui/icons-material/Flag';
import GroupIcon from '@mui/icons-material/Group';
import StatCard from './StatCard';

// Resumen del panel. Los valores reales vendrán de GET /admin/stats (próximo paso).
const STATS = [
  { label: 'Usuarios registrados', icon: <GroupIcon /> },
  { label: 'Avisos activos', icon: <CampaignIcon /> },
  { label: 'Trabajadores disponibles', icon: <EngineeringIcon /> },
  { label: 'Avisos reportados', icon: <FlagIcon /> },
];

export default function OverviewPanel() {
  return (
    <>
      <Typography variant="h3" component="h1" sx={{ fontSize: '2.2rem' }}>
        Resumen
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>Actividad de la plataforma.</Typography>
      <Grid container spacing={2} sx={{ mt: 3 }}>
        {STATS.map((s) => (
          <Grid key={s.label} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard label={s.label} value="—" icon={s.icon} />
          </Grid>
        ))}
      </Grid>
    </>
  );
}
