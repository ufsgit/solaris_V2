import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { SaveStockTransferPayload, StockTransfer } from '../models/stock-transfer.model';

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
export class StockTransferService {
  private readonly api = inject(ApiService);

  getStockTransfers(params?: {
    search?: string;
    status?: string;
    fromWarehouseId?: number | null;
    toWarehouseId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<StockTransfer[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.fromWarehouseId) query.set('fromWarehouseId', String(params.fromWarehouseId));
    if (params?.toWarehouseId) query.set('toWarehouseId', String(params.toWarehouseId));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<StockTransfer[]>>(
      `/web/stock-transfers${qs ? `?${qs}` : ''}`
    );
  }

  createStockTransfer(
    payload: SaveStockTransferPayload
  ): Observable<ApiResponse<StockTransfer>> {
    return this.api.post<ApiResponse<StockTransfer>>('/web/stock-transfers', payload);
  }

  updateStockTransfer(
    id: number,
    payload: SaveStockTransferPayload
  ): Observable<ApiResponse<StockTransfer>> {
    return this.api.put<ApiResponse<StockTransfer>>(`/web/stock-transfers/${id}`, payload);
  }

  deleteStockTransfer(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/stock-transfers/${id}`);
  }
}
