import { Inject, Injectable } from '@nestjs/common';
import type { DepartmentResponse, DistrictResponse, ProvinceResponse, RegionResponse } from '@jobs/contracts';
import { and, asc, eq, isNotNull } from 'drizzle-orm';
import { DB, type Database } from '../../shared/database/database.module.js';
import { departments, districts, provinces } from './locations.schema.js';

// Solo expone ubicaciones de provincias HABILITADAS (is_active): el resto existe en la BD
// pero no se ofrece hasta que se abra esa región.
@Injectable()
export class LocationsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  /** Departamentos que tienen al menos una provincia habilitada. */
  findActiveDepartments(): Promise<DepartmentResponse[]> {
    return this.db
      .selectDistinct({ code: departments.code, name: departments.name })
      .from(departments)
      .innerJoin(provinces, and(eq(provinces.departmentCode, departments.code), eq(provinces.isActive, true)))
      .orderBy(asc(departments.name));
  }

  findActiveProvinces(departmentCode: string): Promise<ProvinceResponse[]> {
    return this.db
      .select({ code: provinces.code, departmentCode: provinces.departmentCode, name: provinces.name })
      .from(provinces)
      .where(and(eq(provinces.departmentCode, departmentCode), eq(provinces.isActive, true)))
      .orderBy(asc(provinces.name));
  }

  /** Provincias habilitadas que tienen coordenadas (candidatas para "usar mi ubicación"). */
  async findActiveProvinceCenters(): Promise<(RegionResponse & { lat: number; lng: number })[]> {
    const rows = await this.db
      .select({
        provinceCode: provinces.code,
        provinceName: provinces.name,
        departmentCode: departments.code,
        departmentName: departments.name,
        lat: provinces.latitude,
        lng: provinces.longitude,
      })
      .from(provinces)
      .innerJoin(departments, eq(departments.code, provinces.departmentCode))
      .where(and(eq(provinces.isActive, true), isNotNull(provinces.latitude), isNotNull(provinces.longitude)));
    return rows.map((r) => ({ ...r, lat: r.lat!, lng: r.lng! }));
  }

  findDistricts(provinceCode: string): Promise<DistrictResponse[]> {
    return this.db
      .select({ code: districts.code, provinceCode: districts.provinceCode, name: districts.name })
      .from(districts)
      .innerJoin(provinces, eq(provinces.code, districts.provinceCode))
      .where(and(eq(districts.provinceCode, provinceCode), eq(provinces.isActive, true)))
      .orderBy(asc(districts.code));
  }
}
