import { z } from 'zod';

// Ubicación jerárquica del Perú con códigos UBIGEO del INEI:
//   departamento (2 dígitos) -> provincia (4 dígitos) -> distrito (6 dígitos)
//   ej.: 04 Arequipa -> 0402 Camaná -> 040201 Camaná
// Avisos y perfiles guardan el ubigeo del DISTRITO; departamento y provincia salen de sus prefijos.
// Las provincias tienen `isActive`: solo las habilitadas aparecen en el selector de región.

export const ubigeoSchema = z.string().regex(/^\d{6}$/, 'Distrito inválido');
export const provinceCodeSchema = z.string().regex(/^\d{4}$/, 'Provincia inválida');
export const departmentCodeSchema = z.string().regex(/^\d{2}$/, 'Departamento inválido');

export const provinceCodeOf = (ubigeo: string) => ubigeo.slice(0, 4);
export const departmentCodeOf = (ubigeo: string) => ubigeo.slice(0, 2);

// ---------- Región de lanzamiento ----------
// Datos que se siembran en la BD (migración 0001_seed_locations.sql) y que la landing usa mientras
// no exista el selector de región. Para abrir una provincia nueva: sembrarla en una migración
// (departamento, provincia y distritos) con is_active = true.

export const LAUNCH_REGION = {
  department: { code: '04', name: 'Arequipa' },
  /** `center`: plaza principal de la capital de provincia (para "usar mi ubicación"). */
  province: { code: '0402', name: 'Camaná', center: { lat: -16.6242, lng: -72.7113 } },
  districts: [
    { code: '040201', name: 'Camaná' },
    { code: '040202', name: 'José María Quimper' },
    { code: '040203', name: 'Mariano Nicolás Valcárcel' },
    { code: '040204', name: 'Mariscal Cáceres' },
    { code: '040205', name: 'Nicolás de Piérola' },
    { code: '040206', name: 'Ocoña' },
    { code: '040207', name: 'Quilca' },
    { code: '040208', name: 'Samuel Pastor' },
  ],
} as const;

// ---------- Requests ----------

/** GET /locations/nearest?lat=&lng= (coordenadas del navegador, solo si el usuario lo permite). */
export const nearestRegionQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});
export type NearestRegionQuery = z.output<typeof nearestRegionQuerySchema>;

/** Más allá de esta distancia se considera que aún no operamos en la zona del usuario. */
export const NEAREST_REGION_MAX_KM = 120;

// ---------- Responses ----------

export type DepartmentResponse = { code: string; name: string };
export type ProvinceResponse = { code: string; departmentCode: string; name: string };
export type DistrictResponse = { code: string; provinceCode: string; name: string };

/** Zona elegida por el usuario. La web la guarda en la cookie `chambapro_region` (JSON). */
export const regionSchema = z.object({
  provinceCode: provinceCodeSchema,
  provinceName: z.string().trim().min(1).max(80),
  departmentCode: departmentCodeSchema,
  departmentName: z.string().trim().min(1).max(80),
});
export type RegionResponse = z.output<typeof regionSchema>;

/** Provincia habilitada más cercana a las coordenadas; null si no hay ninguna con coordenadas. */
export type NearestRegionResponse = {
  region: RegionResponse;
  distanceKm: number;
  /** false si la más cercana está a más de NEAREST_REGION_MAX_KM: aún no llegamos a esa zona. */
  withinCoverage: boolean;
} | null;
