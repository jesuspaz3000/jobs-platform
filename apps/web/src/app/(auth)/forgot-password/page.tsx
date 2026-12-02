import { Suspense } from 'react';
import type { Metadata } from 'next';
import FreshOnNavigation from '@/components/providers/FreshOnNavigation';
import { ForgotPasswordForm } from '@/features/auth';

export const metadata: Metadata = { title: 'Recuperar contraseña', robots: { index: false } };

// Fresh: al volver a entrar no queda el mensaje de "listo" de la vez anterior.
export default function ForgotPasswordPage() {
  return (
    <Suspense>
      <FreshOnNavigation>
        <ForgotPasswordForm />
      </FreshOnNavigation>
    </Suspense>
  );
}
