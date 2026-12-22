import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { PurchaseReturn, SavePurchaseReturnPayload } from '../models/purchase-return.model';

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
export class PurchaseReturnService {
  private readonly api = inject(ApiService);

  getPurchaseReturns(params?: {
    search?: string;
    companyId?: number | null;
    purchaseInvoiceId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<PurchaseReturn[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.companyId) query.set('companyId', String(params.companyId));
    if (params?.purchaseInvoiceId) {
      query.set('purchaseInvoiceId', String(params.purchaseInvoiceId));
    }
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<PurchaseReturn[]>>(
      `/web/purchase-returns${qs ? `?${qs}` : ''}`
    );
  }

  createPurchaseReturn(
    payload: SavePurchaseReturnPayload
  ): Observable<ApiResponse<PurchaseReturn>> {
    return this.api.post<ApiResponse<PurchaseReturn>>('/web/purchase-returns', payload);
  }

  updatePurchaseReturn(
    id: number,
    payload: SavePurchaseReturnPayload
  ): Observable<ApiResponse<PurchaseReturn>> {
    return this.api.put<ApiResponse<PurchaseReturn>>(`/web/purchase-returns/${id}`, payload);
  }

  deletePurchaseReturn(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/purchase-returns/${id}`);
  }
}
