import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { PurchaseOrder, SavePurchaseOrderPayload } from '../models/purchase-order.model';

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
export class PurchaseOrderService {
  private readonly api = inject(ApiService);

  getPurchaseOrders(params?: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<PurchaseOrder[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'ALL') query.set('status', params.status);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<PurchaseOrder[]>>(`/web/purchase-orders${qs ? `?${qs}` : ''}`);
  }

  createPurchaseOrder(payload: SavePurchaseOrderPayload): Observable<ApiResponse<PurchaseOrder>> {
    return this.api.post<ApiResponse<PurchaseOrder>>('/web/purchase-orders', payload);
  }

  updatePurchaseOrder(
    id: number,
    payload: SavePurchaseOrderPayload
  ): Observable<ApiResponse<PurchaseOrder>> {
    return this.api.put<ApiResponse<PurchaseOrder>>(`/web/purchase-orders/${id}`, payload);
  }

  deletePurchaseOrder(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/purchase-orders/${id}`);
  }
}
