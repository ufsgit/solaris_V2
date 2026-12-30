import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Payment, SavePaymentPayload } from '../models/payment.model';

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
export class PaymentService {
  private readonly api = inject(ApiService);

  getPayments(params?: {
    search?: string;
    partyType?: '' | 'customer' | 'supplier';
    paymentType?: '' | 'receipt' | 'payout' | 'advance';
    status?: 'all' | 'active' | 'inactive';
    companyId?: number | null;
    partyId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<Payment[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.partyType) query.set('partyType', params.partyType);
    if (params?.paymentType) query.set('paymentType', params.paymentType);
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.companyId) query.set('companyId', String(params.companyId));
    if (params?.partyId) query.set('partyId', String(params.partyId));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<Payment[]>>(`/web/payments${qs ? `?${qs}` : ''}`);
  }

  createPayment(payload: SavePaymentPayload): Observable<ApiResponse<Payment>> {
    return this.api.post<ApiResponse<Payment>>('/web/payments', payload);
  }

  updatePayment(id: number, payload: SavePaymentPayload): Observable<ApiResponse<Payment>> {
    return this.api.put<ApiResponse<Payment>>(`/web/payments/${id}`, payload);
  }

  deletePayment(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/payments/${id}`);
  }
}
