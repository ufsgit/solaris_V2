import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { SaveWarehousePayload, Warehouse } from '../models/warehouse.model';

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
export class WarehouseService {
  private readonly api = inject(ApiService);

  getWarehouses(params?: {
    search?: string;
    status?: 'all' | 'active' | 'inactive';
    companyId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<Warehouse[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.companyId) query.set('companyId', String(params.companyId));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<Warehouse[]>>(`/web/warehouses${qs ? `?${qs}` : ''}`);
  }

  createWarehouse(payload: SaveWarehousePayload): Observable<ApiResponse<Warehouse>> {
    return this.api.post<ApiResponse<Warehouse>>('/web/warehouses', payload);
  }

  updateWarehouse(id: number, payload: SaveWarehousePayload): Observable<ApiResponse<Warehouse>> {
    return this.api.put<ApiResponse<Warehouse>>(`/web/warehouses/${id}`, payload);
  }

  deleteWarehouse(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/warehouses/${id}`);
  }
}
