import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

// Encabezado de sección: antetítulo + título + bajada, con la barra amarilla característica.
export default function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'left',
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
}) {
  return (
    <Box sx={{ textAlign: align, maxWidth: align === 'center' ? 720 : 'none', mx: align === 'center' ? 'auto' : 0 }}>
      <Typography variant="overline" sx={{ color: 'warning.main' }}>
        {eyebrow}
      </Typography>
      <Typography variant="h2" sx={{ fontSize: { xs: '2.1rem', md: '2.75rem' }, mt: 0.5 }}>
        {title}
      </Typography>
      <Box
        sx={{ width: 64, height: 6, bgcolor: 'primary.main', mt: 1.5, mx: align === 'center' ? 'auto' : 0, borderRadius: 1 }}
      />
      {subtitle && (
        <Typography sx={{ mt: 2, color: 'text.secondary', fontSize: '1.075rem' }}>{subtitle}</Typography>
      )}
    </Box>
  );
}
