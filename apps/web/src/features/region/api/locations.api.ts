import type {
  DepartmentResponse,
  DistrictResponse,
  NearestRegionResponse,
  ProvinceResponse,
} from '@jobs/contracts';
import { http } from '@/lib/http';

// Ubicaciones habilitadas (departamento -> provincia -> distrito) para el selector de zona.
export const locationsApi = {
  departments: () => http.get<DepartmentResponse[]>('/locations/departments'),
  provinces: (departmentCode: string) =>
    http.get<ProvinceResponse[]>(`/locations/departments/${departmentCode}/provinces`),
  districts: (provinceCode: string) => http.get<DistrictResponse[]>(`/locations/provinces/${provinceCode}/districts`),
  /** Las coordenadas solo viajan para este cálculo: la API no las guarda. */
  nearest: (lat: number, lng: number) => http.get<NearestRegionResponse>('/locations/nearest', { lat, lng }),
};
