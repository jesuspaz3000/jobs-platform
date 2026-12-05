import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Typography from '@mui/material/Typography';
import Link from '@/components/ui/Link';

type Props = { label: string; value: ReactNode; icon: ReactNode; caption?: ReactNode; href?: string };

// Tarjeta de indicador del resumen administrativo; con `href` toda la tarjeta es un enlace.
export default function StatCard({ label, value, icon, caption, href }: Props) {
  const body = (
    <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2, height: '100%' }}>
      <Box
        sx={{
          width: 52,
          height: 52,
          borderRadius: 2,
          flexShrink: 0,
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {label}
        </Typography>
        <Typography variant="h4" component="p" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
          {value}
        </Typography>
        {caption && (
          <Typography variant="caption" component="p" sx={{ color: 'text.secondary' }}>
            {caption}
          </Typography>
        )}
      </Box>
    </Box>
  );
  return (
    <Card sx={{ height: '100%' }}>
      {href ? (
        <CardActionArea component={Link} href={href} sx={{ height: '100%' }}>
          {body}
        </CardActionArea>
      ) : (
        body
      )}
    </Card>
  );
}
