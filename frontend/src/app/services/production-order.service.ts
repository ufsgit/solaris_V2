import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  ProductionOrder,
  SaveProductionOrderPayload,
} from '../models/production-order.model';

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
export class ProductionOrderService {
  private readonly api = inject(ApiService);

  getProductionOrders(params?: {
    search?: string;
    status?: string;
    active?: 'all' | 'active' | 'inactive';
    companyId?: number | null;
    warehouseId?: number | null;
    bomId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<ProductionOrder[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'ALL') query.set('status', params.status);
    if (params?.active && params.active !== 'all') query.set('active', params.active);
    if (params?.companyId) query.set('companyId', String(params.companyId));
    if (params?.warehouseId) query.set('warehouseId', String(params.warehouseId));
    if (params?.bomId) query.set('bomId', String(params.bomId));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<ProductionOrder[]>>(
      `/web/production-orders${qs ? `?${qs}` : ''}`
    );
  }

  createProductionOrder(
    payload: SaveProductionOrderPayload
  ): Observable<ApiResponse<ProductionOrder>> {
    return this.api.post<ApiResponse<ProductionOrder>>('/web/production-orders', payload);
  }

  updateProductionOrder(
    id: number,
    payload: SaveProductionOrderPayload
  ): Observable<ApiResponse<ProductionOrder>> {
    return this.api.put<ApiResponse<ProductionOrder>>(`/web/production-orders/${id}`, payload);
  }

  deleteProductionOrder(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/production-orders/${id}`);
  }
}
