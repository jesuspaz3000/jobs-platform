'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import CampaignIcon from '@mui/icons-material/Campaign';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';

/** Sin resultados: invita a publicar lo que se necesita. */
export default function WorkersEmpty({ filtered }: { filtered: boolean }) {
  return (
    <Box sx={{ py: 8, px: 2, textAlign: 'center', border: 1, borderStyle: 'dashed', borderColor: 'divider', borderRadius: 2 }}>
      <SearchOffIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
      <Typography variant="h6" component="p" sx={{ mt: 1 }}>
        {filtered ? 'Nadie coincide con esos filtros' : 'Todavía no hay trabajadores en esta zona'}
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 0.5, maxWidth: 480, mx: 'auto' }}>
        {filtered
          ? 'Quita algún filtro o publica lo que necesitas para que te escriban.'
          : 'Publica lo que necesitas y deja que te escriban.'}
      </Typography>
      <Button component={Link} href={`${routes.newPost}?type=HIRING`} variant="contained" startIcon={<CampaignIcon />} sx={{ mt: 3 }}>
        Publicar que necesito personal
      </Button>
    </Box>
  );
}
