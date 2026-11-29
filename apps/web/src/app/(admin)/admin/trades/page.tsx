import type { Metadata } from 'next';
import PagePlaceholder from '@/components/layout/PagePlaceholder';

export const metadata: Metadata = { title: 'Oficios' };

export default function AdminTradesPage() {
  return <PagePlaceholder title="Oficios" description="Catálogo de oficios y especialidades de construcción." />;
}
