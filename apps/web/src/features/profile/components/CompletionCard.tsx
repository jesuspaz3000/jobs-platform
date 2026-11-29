import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import LinearProgress from '@mui/material/LinearProgress';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import type { profileCompletion } from '@jobs/contracts';

type Completion = ReturnType<typeof profileCompletion>;

/** Avance del perfil: porcentaje y lista de lo que falta. */
export default function CompletionCard({ completion }: { completion: Completion }) {
  const { percent, steps } = completion;
  return (
    <Card sx={{ p: 2.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Typography variant="h6" component="h2">
          Tu perfil
        </Typography>
        <Typography variant="h5" component="p" sx={{ fontWeight: 800, color: percent === 100 ? 'success.main' : 'warning.main' }}>
          {percent}%
        </Typography>
      </Box>
      <LinearProgress
        variant="determinate"
        value={percent}
        color={percent === 100 ? 'success' : 'primary'}
        sx={{ mt: 1, height: 8, borderRadius: 4 }}
        aria-label="Avance del perfil"
      />
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1.5 }}>
        {percent === 100 ? '¡Perfil completo! Así te eligen con confianza.' : 'Los perfiles completos reciben más mensajes.'}
      </Typography>
      <List dense sx={{ mt: 1 }}>
        {steps.map((s) => (
          <ListItem key={s.key} disableGutters>
            <ListItemIcon sx={{ minWidth: 32 }}>
              {s.done ? (
                <CheckCircleIcon fontSize="small" color="success" />
              ) : (
                <RadioButtonUncheckedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              )}
            </ListItemIcon>
            <ListItemText
              primary={s.label}
              slotProps={{ primary: { sx: { color: s.done ? 'text.secondary' : 'text.primary', fontWeight: s.done ? 400 : 600 } } }}
            />
          </ListItem>
        ))}
      </List>
    </Card>
  );
}
