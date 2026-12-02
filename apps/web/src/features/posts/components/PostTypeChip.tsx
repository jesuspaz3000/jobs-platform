'use client';

import Chip, { type ChipProps } from '@mui/material/Chip';
import EngineeringIcon from '@mui/icons-material/Engineering';
import PersonSearchIcon from '@mui/icons-material/PersonSearch';
import type { PostType } from '@jobs/contracts';

/** Textos cortos para la tarjeta (los largos están en POST_TYPES). */
const LABELS: Record<PostType, string> = { HIRING: 'Se necesita', AVAILABLE: 'Disponible' };

/** "Se necesita" (amarillo) o "Disponible" (verde): se distinguen de un vistazo. */
// Cliente: desde un componente de servidor, el ícono llega a <Chip> diferido, MUI no lo reconoce como
// elemento y lo omite en el HTML (error de hidratación en la landing).
export default function PostTypeChip({ type, ...props }: { type: PostType } & Omit<ChipProps, 'label' | 'color' | 'icon'>) {
  return (
    <Chip
      size="small"
      icon={type === 'HIRING' ? <PersonSearchIcon /> : <EngineeringIcon />}
      label={LABELS[type]}
      color={type === 'HIRING' ? 'primary' : 'success'}
      {...props}
      sx={{ fontWeight: 700, ...props.sx }}
    />
  );
}
