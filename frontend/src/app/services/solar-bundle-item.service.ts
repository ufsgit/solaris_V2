import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  SaveSolarBundleItemPayload,
  SolarBundleItem,
} from '../models/solar-bundle-item.model';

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
export class SolarBundleItemService {
  private readonly api = inject(ApiService);

  getBundleItems(params?: {
    bundleId?: number | null;
    itemId?: number | null;
    status?: 'all' | 'active' | 'inactive';
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<SolarBundleItem[]>> {
    const query = new URLSearchParams();
    if (params?.bundleId) query.set('bundleId', String(params.bundleId));
    if (params?.itemId) query.set('itemId', String(params.itemId));
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<SolarBundleItem[]>>(
      `/web/solar-bundle-items${qs ? `?${qs}` : ''}`
    );
  }

  createBundleItem(
    payload: SaveSolarBundleItemPayload
  ): Observable<ApiResponse<SolarBundleItem>> {
    return this.api.post<ApiResponse<SolarBundleItem>>('/web/solar-bundle-items', payload);
  }

  updateBundleItem(
    id: number,
    payload: SaveSolarBundleItemPayload
  ): Observable<ApiResponse<SolarBundleItem>> {
    return this.api.put<ApiResponse<SolarBundleItem>>(
      `/web/solar-bundle-items/${id}`,
      payload
    );
  }

  deleteBundleItem(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/solar-bundle-items/${id}`);
  }
}
