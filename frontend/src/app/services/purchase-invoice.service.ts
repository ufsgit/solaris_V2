import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { PurchaseInvoice, SavePurchaseInvoicePayload } from '../models/purchase-invoice.model';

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
export class PurchaseInvoiceService {
  private readonly api = inject(ApiService);

  getPurchaseInvoices(params?: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<PurchaseInvoice[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<PurchaseInvoice[]>>(
      `/web/purchase-invoices${qs ? `?${qs}` : ''}`
    );
  }

  createPurchaseInvoice(
    payload: SavePurchaseInvoicePayload
  ): Observable<ApiResponse<PurchaseInvoice>> {
    return this.api.post<ApiResponse<PurchaseInvoice>>('/web/purchase-invoices', payload);
  }

  updatePurchaseInvoice(
    id: number,
    payload: SavePurchaseInvoicePayload
  ): Observable<ApiResponse<PurchaseInvoice>> {
    return this.api.put<ApiResponse<PurchaseInvoice>>(`/web/purchase-invoices/${id}`, payload);
  }

  deletePurchaseInvoice(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/purchase-invoices/${id}`);
  }
}
