import { Suspense } from 'react';
import type { Metadata } from 'next';
import Container from '@mui/material/Container';
import { AccountOverview } from '@/features/account';

export const metadata: Metadata = { title: 'Mi cuenta', robots: { index: false } };

// Área del usuario (requiere sesión: src/proxy.ts + verificación con la API en el cliente).
export default function AccountPage() {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Suspense>
        <AccountOverview />
      </Suspense>
    </Container>
  );
}
