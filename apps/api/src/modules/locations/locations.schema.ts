import { boolean, doublePrecision, index, pgTable, varchar } from 'drizzle-orm/pg-core';
import { timestamps } from '../../shared/database/columns.js';

// ------------------------------------------------------------
// Ubicaciones del Perú (UBIGEO INEI). La PK es el propio código: es estable, legible
// y permite filtrar por prefijo (ej. todos los distritos de la provincia 0402).
// ------------------------------------------------------------

export const departments = pgTable('departments', {
  code: varchar({ length: 2 }).primaryKey(),
  name: varchar({ length: 100 }).notNull(),
  ...timestamps,
});

export const provinces = pgTable(
  'provinces',
  {
    code: varchar({ length: 4 }).primaryKey(),
    departmentCode: varchar({ length: 2 })
      .notNull()
      .references(() => departments.code),
    name: varchar({ length: 100 }).notNull(),
    /** Provincia habilitada en la plataforma (aparece en el selector de región). */
    isActive: boolean().notNull().default(false),
    /** Centro de la capital de provincia: para sugerir la zona con "usar mi ubicación". */
    latitude: doublePrecision(),
    longitude: doublePrecision(),
    ...timestamps,
  },
  (t) => [index('provinces_department_idx').on(t.departmentCode)],
);

export const districts = pgTable(
  'districts',
  {
    code: varchar({ length: 6 }).primaryKey(), // ubigeo
    provinceCode: varchar({ length: 4 })
      .notNull()
      .references(() => provinces.code),
    name: varchar({ length: 100 }).notNull(),
    ...timestamps,
  },
  (t) => [index('districts_province_idx').on(t.provinceCode)],
);
