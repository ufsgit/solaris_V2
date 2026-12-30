import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { SaveVehicleLogPayload, VehicleLog } from '../models/vehicle-log.model';

export interface VehicleLogListResponse {
  data: VehicleLog[];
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
export class VehicleLogService {
  constructor(private api: ApiService) {}

  getVehicleLogs(params: {
    search?: string;
    logType?: string;
    active?: string;
    vehicleId?: number | string;
    serviceRequestId?: number | string;
    page?: number;
    limit?: number;
  } = {}): Observable<VehicleLogListResponse> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.logType && params.logType !== 'ALL') query.set('logType', params.logType);
    if (params.active && params.active !== 'all') query.set('active', params.active);
    if (params.vehicleId) query.set('vehicleId', String(params.vehicleId));
    if (params.serviceRequestId) query.set('serviceRequestId', String(params.serviceRequestId));
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<VehicleLogListResponse>(`/web/vehicle-logs${qs ? `?${qs}` : ''}`);
  }

  getVehicleLogById(id: number): Observable<{ data: VehicleLog }> {
    return this.api.get<{ data: VehicleLog }>(`/web/vehicle-logs/${id}`);
  }

  createVehicleLog(
    payload: SaveVehicleLogPayload
  ): Observable<{ data: VehicleLog; message?: string }> {
    return this.api.post<{ data: VehicleLog; message?: string }>(
      '/web/vehicle-logs',
      payload
    );
  }

  updateVehicleLog(
    id: number,
    payload: Partial<SaveVehicleLogPayload>
  ): Observable<{ data: VehicleLog; message?: string }> {
    return this.api.put<{ data: VehicleLog; message?: string }>(
      `/web/vehicle-logs/${id}`,
      payload
    );
  }

  deleteVehicleLog(id: number): Observable<{ message?: string }> {
    return this.api.delete<{ message?: string }>(`/web/vehicle-logs/${id}`);
  }
}
