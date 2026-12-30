import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { SaveSupplierPayload, Supplier } from '../models/supplier.model';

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
export class SupplierService {
  private readonly api = inject(ApiService);

  getSuppliers(params?: {
    search?: string;
    status?: 'all' | 'active' | 'inactive';
    companyId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<Supplier[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.companyId) query.set('companyId', String(params.companyId));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<Supplier[]>>(`/web/suppliers${qs ? `?${qs}` : ''}`);
  }

  createSupplier(payload: SaveSupplierPayload): Observable<ApiResponse<Supplier>> {
    return this.api.post<ApiResponse<Supplier>>('/web/suppliers', payload);
  }

  updateSupplier(id: number, payload: SaveSupplierPayload): Observable<ApiResponse<Supplier>> {
    return this.api.put<ApiResponse<Supplier>>(`/web/suppliers/${id}`, payload);
  }

  deleteSupplier(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/suppliers/${id}`);
  }
}
