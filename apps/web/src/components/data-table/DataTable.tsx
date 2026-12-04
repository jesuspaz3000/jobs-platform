'use client';

import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import { PAGE_SIZE_OPTIONS, type Paginated } from '@jobs/contracts';
import { useTableParams } from './useTableParams';

export type Column<T> = {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  align?: 'left' | 'center' | 'right';
  maxWidth?: number;
  /** Evita el salto de línea (ej. columna de acciones). */
  nowrap?: boolean;
};

type Props<T> = {
  columns: Column<T>[];
  /** Página que devolvió la API. */
  data: Paginated<T>;
  getRowId: (row: T) => number;
  emptyMessage: string;
  'aria-label': string;
};

const PAGE_LABELS = { first: 'Primera página', last: 'Última página', next: 'Página siguiente', previous: 'Página anterior' };

/** Tabla paginada reutilizable: la página y su tamaño viven en la URL; los datos los trae el servidor. */
export default function DataTable<T>({ columns, data, getRowId, emptyMessage, 'aria-label': ariaLabel }: Props<T>) {
  const { setParams, isPending } = useTableParams();

  return (
    <Paper variant="outlined" sx={{ mt: 2, position: 'relative', overflow: 'hidden' }}>
      {/* Mientras llega la otra página, la actual sigue visible. */}
      <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, zIndex: 1 }}>
        {isPending && <LinearProgress sx={{ height: 2 }} aria-label="Cargando" />}
      </Box>

      <TableContainer sx={{ opacity: isPending ? 0.6 : 1, transition: 'opacity .15s' }}>
        <Table size="small" aria-label={ariaLabel}>
          <TableHead>
            <TableRow>
              {columns.map((c) => (
                <TableCell key={c.key} align={c.align} sx={{ whiteSpace: 'nowrap' }}>
                  {c.header}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {data.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length} sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
            {data.items.map((row) => (
              <TableRow key={getRowId(row)} hover>
                {columns.map((c) => (
                  <TableCell key={c.key} align={c.align} sx={{ maxWidth: c.maxWidth, whiteSpace: c.nowrap ? 'nowrap' : undefined }}>
                    {c.render(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={data.total}
        page={Math.min(data.page, data.totalPages) - 1}
        rowsPerPage={data.pageSize}
        rowsPerPageOptions={[...PAGE_SIZE_OPTIONS]}
        onPageChange={(_, page) => setParams({ page: page + 1 })}
        onRowsPerPageChange={(e) => setParams({ pageSize: Number(e.target.value), page: 1 })}
        labelRowsPerPage="Filas por página"
        labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
        getItemAriaLabel={(type) => PAGE_LABELS[type]}
      />
    </Paper>
  );
}
