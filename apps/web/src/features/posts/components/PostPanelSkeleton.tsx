import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';

/** Lo que se ve en el panel mientras llega el aviso elegido: la misma forma que PostPanel. */
export default function PostPanelSkeleton() {
  return (
    <Box sx={{ p: { md: 3, lg: 3.5 } }} aria-busy="true" aria-label="Cargando aviso">
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Skeleton variant="rounded" width={110} height={26} sx={{ borderRadius: 4 }} />
        <Skeleton width={130} />
      </Stack>
      <Skeleton variant="text" sx={{ mt: 1.5, fontSize: '2rem', width: '85%' }} />
      <Skeleton variant="text" sx={{ fontSize: '1.25rem', width: '45%' }} />
      <Skeleton variant="text" sx={{ width: '55%' }} />
      <Stack direction="row" spacing={1.5} sx={{ mt: 2.5 }}>
        <Skeleton variant="rounded" height={54} sx={{ flex: 1 }} />
        <Skeleton variant="rounded" height={54} width={150} />
      </Stack>
      <Skeleton variant="rounded" sx={{ mt: 3, width: '100%', height: 'auto', aspectRatio: '4 / 3', borderRadius: 2 }} />
      <Divider sx={{ my: 3 }} />
      <Skeleton variant="text" sx={{ fontSize: '1.25rem', width: 140, mb: 2 }} />
      {[70, 60, 80, 50].map((w) => (
        <Skeleton key={w} variant="text" sx={{ width: `${w}%` }} />
      ))}
    </Box>
  );
}
