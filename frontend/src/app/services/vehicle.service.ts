import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { SaveVehiclePayload, Vehicle } from '../models/vehicle.model';

export interface VehicleListResponse {
  data: Vehicle[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable({
  providedIn: 'root',
})
export class VehicleService {
  constructor(private api: ApiService) {}

  getVehicles(params: {
    search?: string;
    active?: string;
    companyId?: number | string;
    assignedTechId?: number | string;
    page?: number;
    limit?: number;
  } = {}): Observable<VehicleListResponse> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.active && params.active !== 'all') query.set('active', params.active);
    if (params.companyId) query.set('companyId', String(params.companyId));
    if (params.assignedTechId) query.set('assignedTechId', String(params.assignedTechId));
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<VehicleListResponse>(`/web/vehicles${qs ? `?${qs}` : ''}`);
  }

  getVehicleById(id: number): Observable<{ data: Vehicle }> {
    return this.api.get<{ data: Vehicle }>(`/web/vehicles/${id}`);
  }

  createVehicle(
    payload: SaveVehiclePayload
  ): Observable<{ data: Vehicle; message?: string }> {
    return this.api.post<{ data: Vehicle; message?: string }>('/web/vehicles', payload);
  }

  updateVehicle(
    id: number,
    payload: Partial<SaveVehiclePayload>
  ): Observable<{ data: Vehicle; message?: string }> {
    return this.api.put<{ data: Vehicle; message?: string }>(`/web/vehicles/${id}`, payload);
  }

  deleteVehicle(id: number): Observable<{ message?: string }> {
    return this.api.delete<{ message?: string }>(`/web/vehicles/${id}`);
  }
}
