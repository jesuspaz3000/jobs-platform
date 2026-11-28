import type { Metadata } from 'next';
import PagePlaceholder from '@/components/layout/PagePlaceholder';

export const metadata: Metadata = { title: 'Avisos' };

export default function AdminPostsPage() {
  return <PagePlaceholder title="Avisos" description="Moderación: revisar, ocultar o cerrar avisos reportados." />;
}
