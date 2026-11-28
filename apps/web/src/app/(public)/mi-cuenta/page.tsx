import type { Metadata } from 'next';
import Container from '@mui/material/Container';
import PagePlaceholder from '@/components/layout/PagePlaceholder';

export const metadata: Metadata = { title: 'Mi cuenta' };

// Área del usuario: su perfil, sus avisos y sus conversaciones (requiere sesión).
export default function AccountPage() {
  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <PagePlaceholder title="Mi cuenta" description="Tu perfil, tus avisos publicados y tus mensajes." />
    </Container>
  );
}
