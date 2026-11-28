import type { Metadata } from 'next';
import PagePlaceholder from '@/components/layout/PagePlaceholder';

export const metadata: Metadata = { title: 'Usuarios' };

export default function AdminUsersPage() {
  return <PagePlaceholder title="Usuarios" description="Listado de usuarios, suspensión y asignación de administradores." />;
}
