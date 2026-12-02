import { Suspense } from 'react';
import type { Metadata } from 'next';
import FreshOnNavigation from '@/components/providers/FreshOnNavigation';
import { ResetPasswordForm } from '@/features/auth';

export const metadata: Metadata = { title: 'Nueva contraseña', robots: { index: false } };

// Fresh: al volver a entrar no queda el mensaje de "listo" de la vez anterior.
export default function ResetPasswordPage() {
  return (
    <Suspense>
      <FreshOnNavigation>
        <ResetPasswordForm />
      </FreshOnNavigation>
    </Suspense>
  );
}
