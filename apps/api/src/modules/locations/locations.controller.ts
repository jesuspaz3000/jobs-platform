import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  departmentCodeSchema,
  nearestRegionQuerySchema,
  provinceCodeSchema,
  type DepartmentResponse,
  type DistrictResponse,
  type NearestRegionQuery,
  type NearestRegionResponse,
  type ProvinceResponse,
} from '@jobs/contracts';
import { Public } from '../../shared/http/public.decorator.js';
import { LocationsRepository } from './locations.repository.js';
import { LocationsService } from './locations.service.js';

// Selector de región (departamento -> provincia -> distrito). Públicas: la landing las usa sin sesión.
@ApiTags('locations')
@Public()
@Controller('locations')
export class LocationsController {
  constructor(
    private readonly locations: LocationsRepository,
    private readonly service: LocationsService,
  ) {}

  @Get('departments')
  @ApiOperation({ summary: 'Departamentos con al menos una provincia habilitada' })
  departments(): Promise<DepartmentResponse[]> {
    return this.locations.findActiveDepartments();
  }

  @Get('departments/:code/provinces')
  @ApiOperation({ summary: 'Provincias habilitadas de un departamento' })
  provinces(@Param('code', { schema: departmentCodeSchema }) code: string): Promise<ProvinceResponse[]> {
    return this.locations.findActiveProvinces(code);
  }

  @Get('nearest')
  @ApiOperation({ summary: 'Provincia habilitada más cercana a unas coordenadas (no se guardan)' })
  nearest(@Query({ schema: nearestRegionQuerySchema }) query: NearestRegionQuery): Promise<NearestRegionResponse> {
    return this.service.nearestRegion(query);
  }

  @Get('provinces/:code/districts')
  @ApiOperation({ summary: 'Distritos de una provincia habilitada' })
  districts(@Param('code', { schema: provinceCodeSchema }) code: string): Promise<DistrictResponse[]> {
    return this.locations.findDistricts(code);
  }
}
