import type { Metadata } from 'next';
import Container from '@mui/material/Container';
import PagePlaceholder from '@/components/layout/PagePlaceholder';

export const metadata: Metadata = { title: 'Publicar aviso' };

// Formulario para publicar un aviso (requiere sesión: ver src/proxy.ts).
export default function NewPostPage() {
  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <PagePlaceholder
        title="Publicar aviso"
        description="Formulario de aviso: tipo, oficios, distrito, pago, fotos y contacto por WhatsApp."
      />
    </Container>
  );
}
