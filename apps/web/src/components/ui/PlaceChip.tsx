'use client';

import Chip, { type ChipProps } from '@mui/material/Chip';
import PlaceIcon from '@mui/icons-material/Place';
import Link from '@/components/ui/Link';

// Chip con ícono de ubicación (opcionalmente enlace). Es Client Component a propósito: MUI Chip
// solo pinta `icon` si pasa React.isValidElement, y un elemento enviado desde un Server Component
// puede llegar al cliente como referencia diferida (lazy) durante la hidratación -> el servidor
// pinta el <svg> y el cliente no (hydration mismatch). Creando el ícono aquí, ambos coinciden.
// Regla general: en Server Components no pasar íconos por props `icon`/`avatar` de Chip.
export default function PlaceChip({ href, ...props }: Omit<ChipProps, 'icon'> & { href?: string }) {
  if (href) return <Chip icon={<PlaceIcon />} component={Link} href={href} clickable {...props} />;
  return <Chip icon={<PlaceIcon />} {...props} />;
}
