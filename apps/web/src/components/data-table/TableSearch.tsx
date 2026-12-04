'use client';

import { useEffect, useRef, useState } from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import ClearIcon from '@mui/icons-material/Clear';
import SearchIcon from '@mui/icons-material/Search';
import { useTableParams } from './useTableParams';

/** Espera después de la última tecla antes de buscar. */
const DELAY_MS = 400;

/** Búsqueda de una tabla: filtra sola al dejar de escribir (?q= en la URL) y vuelve a la página 1. */
export default function TableSearch({ placeholder }: { placeholder: string }) {
  const { setParams, current, isPending } = useTableParams();
  const urlQuery = current('q');
  const [value, setValue] = useState(urlQuery);
  const [syncedQuery, setSyncedQuery] = useState(urlQuery);
  // Lo último que envió este campo: su llegada a la URL no debe pisar lo que se siguió escribiendo.
  const [sentQuery, setSentQuery] = useState(urlQuery);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // La URL cambió por fuera (Atrás/Adelante, un link): el campo se actualiza.
  if (urlQuery !== syncedQuery) {
    setSyncedQuery(urlQuery);
    if (urlQuery !== sentQuery) {
      setSentQuery(urlQuery);
      setValue(urlQuery);
    }
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  const change = (next: string, delay = DELAY_MS) => {
    setValue(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const q = next.trim();
      setSentQuery(q);
      setParams({ q, page: 1 }, 'replace');
    }, delay);
  };

  return (
    <TextField
      size="small"
      value={value}
      onChange={(e) => change(e.target.value)}
      placeholder={placeholder}
      sx={{ flexGrow: 1, maxWidth: { sm: 480 } }}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              {isPending ? (
                <CircularProgress size={18} aria-label="Buscando" />
              ) : value ? (
                <IconButton size="small" edge="end" aria-label="Limpiar búsqueda" onClick={() => change('', 0)}>
                  <ClearIcon fontSize="small" />
                </IconButton>
              ) : null}
            </InputAdornment>
          ),
        },
        htmlInput: { 'aria-label': placeholder, maxLength: 100 },
      }}
    />
  );
}
