'use client';

import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useTableParams } from './useTableParams';

type Props = {
  /** Nombre del parámetro en la URL (ej. "status"). */
  param: string;
  label: string;
  /** valor -> texto */
  options: Record<string, string>;
  /** Texto de la opción vacía (sin filtro). */
  emptyLabel?: string;
};

/** Filtro de una tabla en la URL (?status=ACTIVE); al cambiarlo vuelve a la página 1. */
export default function TableFilterSelect({ param, label, options, emptyLabel = 'Todos' }: Props) {
  const { setParams, current } = useTableParams();
  const value = current(param);

  return (
    <TextField
      select
      size="small"
      label={label}
      value={value in options ? value : ''}
      onChange={(e) => setParams({ [param]: e.target.value, page: 1 })}
      // El tema pone todos los campos a todo el ancho: aquí solo lo necesario.
      fullWidth={false}
      sx={{ width: { xs: '100%', sm: 170 }, flexShrink: 0 }}
      slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
    >
      <MenuItem value="">{emptyLabel}</MenuItem>
      {Object.entries(options).map(([key, text]) => (
        <MenuItem key={key} value={key}>
          {text}
        </MenuItem>
      ))}
    </TextField>
  );
}
