'use client';

import { useState } from 'react';
import dayjs, { type Dayjs } from 'dayjs';
import 'dayjs/locale/es';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { esES } from '@mui/x-date-pickers/locales';

const FORMAT = 'YYYY-MM-DD';
const localeText = esES.components.MuiLocalizationProvider.defaultProps.localeText;

type Props = {
  label: string;
  /** Día sin hora (YYYY-MM-DD), como lo guarda la API; null = sin fecha. */
  value: string | null;
  onChange: (value: string | null) => void;
  /** Primer día que se puede elegir (YYYY-MM-DD). */
  minDate?: string;
  helperText?: React.ReactNode;
  error?: boolean;
};

/**
 * Fecha con el calendario de MUI, en español (dd/mm/aaaa, semana desde el lunes).
 * En el celular abre el calendario en pantalla completa; en la computadora, un desplegable.
 */
export default function DateField({ label, value, onChange, minDate, helperText, error }: Props) {
  // Lo que muestra el campo (puede estar a medio escribir); al formulario solo llega una fecha válida.
  const [draft, setDraft] = useState<Dayjs | null>(() => (value ? dayjs(value) : null));

  const handleChange = (next: Dayjs | null) => {
    setDraft(next);
    if (next === null) onChange(null);
    else if (next.isValid()) onChange(next.format(FORMAT));
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es" localeText={localeText}>
      <DatePicker
        label={label}
        value={draft}
        onChange={handleChange}
        minDate={minDate ? dayjs(minDate) : undefined}
        format="DD/MM/YYYY"
        slotProps={{
          textField: { fullWidth: true, helperText, error },
          field: { clearable: true },
          actionBar: { actions: ['clear', 'today', 'accept'] },
        }}
      />
    </LocalizationProvider>
  );
}
