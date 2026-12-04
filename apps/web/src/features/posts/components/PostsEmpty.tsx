import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';

/** Sin avisos: invita a publicar el primero (o a quitar filtros). */
export default function PostsEmpty({ filtered }: { filtered: boolean }) {
  return (
    <Box sx={{ py: 8, px: 2, textAlign: 'center', border: 1, borderStyle: 'dashed', borderColor: 'divider', borderRadius: 2 }}>
      <SearchOffIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
      <Typography variant="h6" component="p" sx={{ mt: 1 }}>
        {filtered ? 'No hay avisos con esos filtros' : 'Todavía no hay avisos en esta zona'}
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 0.5, maxWidth: 480, mx: 'auto' }}>
        {filtered
          ? 'Prueba con otro oficio o con todo el distrito. También puedes publicar lo que buscas.'
          : 'Sé el primero: publicar es gratis y lo ven todos los trabajadores de la zona.'}
      </Typography>
      <Button component={Link} href={`${routes.newPost}?type=HIRING`} variant="contained" startIcon={<AddIcon />} sx={{ mt: 3 }}>
        Publicar aviso
      </Button>
    </Box>
  );
}
