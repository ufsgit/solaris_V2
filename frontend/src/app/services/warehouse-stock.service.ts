import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { SaveWarehouseStockPayload, WarehouseStock } from '../models/warehouse-stock.model';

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
export class WarehouseStockService {
  private readonly api = inject(ApiService);

  getWarehouseStocks(params?: {
    warehouseId?: number | null;
    itemId?: number | null;
    status?: 'all' | 'active' | 'inactive';
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<WarehouseStock[]>> {
    const query = new URLSearchParams();
    if (params?.warehouseId) query.set('warehouseId', String(params.warehouseId));
    if (params?.itemId) query.set('itemId', String(params.itemId));
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<WarehouseStock[]>>(
      `/web/warehouse-stock${qs ? `?${qs}` : ''}`
    );
  }

  createWarehouseStock(
    payload: SaveWarehouseStockPayload
  ): Observable<ApiResponse<WarehouseStock>> {
    return this.api.post<ApiResponse<WarehouseStock>>('/web/warehouse-stock', payload);
  }

  updateWarehouseStock(
    id: number,
    payload: SaveWarehouseStockPayload
  ): Observable<ApiResponse<WarehouseStock>> {
    return this.api.put<ApiResponse<WarehouseStock>>(`/web/warehouse-stock/${id}`, payload);
  }

  deleteWarehouseStock(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/warehouse-stock/${id}`);
  }
}
