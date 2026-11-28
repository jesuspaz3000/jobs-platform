import { Suspense } from 'react';
import type { Metadata } from 'next';
import { LoginForm } from '@/features/auth';

export const metadata: Metadata = { title: 'Ingresar' };

// Suspense: el formulario lee ?next= (useSearchParams) y eso solo se conoce al pedir la página.
export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
