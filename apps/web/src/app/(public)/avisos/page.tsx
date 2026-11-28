import type { Metadata } from 'next';
import Container from '@mui/material/Container';
import PagePlaceholder from '@/components/layout/PagePlaceholder';

export const metadata: Metadata = { title: 'Avisos de construcción' };

// Listado público de avisos con filtros (?tipo=&oficio=&distrito=). Próximo paso: feature posts.
export default function PostsPage() {
  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <PagePlaceholder
        title="Avisos"
        description="Aquí aparecerán los avisos de “Se necesita” y “Disponible”, con filtros por oficio y distrito."
      />
    </Container>
  );
}
