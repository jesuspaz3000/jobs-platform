import { Injectable } from '@nestjs/common';
import { NEAREST_REGION_MAX_KM, type NearestRegionQuery, type NearestRegionResponse } from '@jobs/contracts';
import { nearest } from './geo.js';
import { LocationsRepository } from './locations.repository.js';

@Injectable()
export class LocationsService {
  constructor(private readonly repository: LocationsRepository) {}

  /**
   * Sugiere la provincia habilitada más cercana a las coordenadas del navegador.
   * Las coordenadas no se guardan ni se registran: solo se usan para este cálculo.
   */
  async nearestRegion(query: NearestRegionQuery): Promise<NearestRegionResponse> {
    const centers = await this.repository.findActiveProvinceCenters();
    const best = nearest({ lat: query.lat, lng: query.lng }, centers);
    if (!best) return null;

    const { lat: _lat, lng: _lng, ...region } = best.item;
    const distanceKm = Math.round(best.distanceKm);
    return { region, distanceKm, withinCoverage: distanceKm <= NEAREST_REGION_MAX_KM };
  }
}
