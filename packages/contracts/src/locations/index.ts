import { z } from 'zod';

// Distritos de la provincia de Camaná (Arequipa). Los avisos y perfiles se ubican por distrito.
export const CAMANA_DISTRICTS = [
  { code: 'CAMANA', name: 'Camaná' },
  { code: 'JOSE_MARIA_QUIMPER', name: 'José María Quimper' },
  { code: 'MARIANO_NICOLAS_VALCARCEL', name: 'Mariano Nicolás Valcárcel' },
  { code: 'MARISCAL_CACERES', name: 'Mariscal Cáceres' },
  { code: 'NICOLAS_DE_PIEROLA', name: 'Nicolás de Piérola' },
  { code: 'OCONA', name: 'Ocoña' },
  { code: 'QUILCA', name: 'Quilca' },
  { code: 'SAMUEL_PASTOR', name: 'Samuel Pastor (La Pampa)' },
] as const;

export type DistrictCode = (typeof CAMANA_DISTRICTS)[number]['code'];

export const DISTRICT_CODES = CAMANA_DISTRICTS.map((d) => d.code) as [DistrictCode, ...DistrictCode[]];

export const districtSchema = z.enum(DISTRICT_CODES, 'Distrito inválido');

export function districtName(code: string): string {
  return CAMANA_DISTRICTS.find((d) => d.code === code)?.name ?? code;
}
