import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  SaveSolarPlantBundlePayload,
  SolarPlantBundle,
} from '../models/solar-plant-bundle.model';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable({ providedIn: 'root' })
export class SolarPlantBundleService {
  private readonly api = inject(ApiService);

  getBundles(params?: {
    search?: string;
    status?: 'all' | 'active' | 'inactive';
    companyId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<SolarPlantBundle[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.companyId) query.set('companyId', String(params.companyId));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<SolarPlantBundle[]>>(
      `/web/solar-plant-bundles${qs ? `?${qs}` : ''}`
    );
  }

  createBundle(
    payload: SaveSolarPlantBundlePayload
  ): Observable<ApiResponse<SolarPlantBundle>> {
    return this.api.post<ApiResponse<SolarPlantBundle>>('/web/solar-plant-bundles', payload);
  }

  updateBundle(
    id: number,
    payload: SaveSolarPlantBundlePayload
  ): Observable<ApiResponse<SolarPlantBundle>> {
    return this.api.put<ApiResponse<SolarPlantBundle>>(
      `/web/solar-plant-bundles/${id}`,
      payload
    );
  }

  deleteBundle(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/solar-plant-bundles/${id}`);
  }
}
