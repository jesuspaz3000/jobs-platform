import type { Metadata } from 'next';
import AdminShell from '@/components/layout/AdminShell';

export const metadata: Metadata = {
  title: { default: 'Panel administrativo', template: '%s | Admin' },
  robots: { index: false, follow: false },
};

// Panel administrativo (rol ADMIN): moderación de avisos, usuarios y catálogo de oficios.
// El proxy solo verifica que exista la cookie; el rol lo validará la API (GET /auth/me).
export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  return <AdminShell>{children}</AdminShell>;
}
