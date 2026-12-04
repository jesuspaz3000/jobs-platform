import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PagePlaceholder from '@/components/layout/PagePlaceholder';
import { getServerMe } from '@/features/auth/api/auth.server';

export const metadata: Metadata = { title: 'Oficios' };

// Solo administradores (los moderadores no editan el catálogo).
export default async function AdminTradesPage() {
  if ((await getServerMe())?.user.role !== 'ADMIN') notFound();
  return <PagePlaceholder title="Oficios" description="Catálogo de oficios y especialidades de construcción." />;
}
