import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { BomHeader, SaveBomHeaderPayload } from '../models/bom-header.model';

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
export class BomHeaderService {
  private readonly api = inject(ApiService);

  getBomHeaders(params?: {
    search?: string;
    status?: 'all' | 'active' | 'inactive';
    companyId?: number | null;
    finishedItemId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<BomHeader[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.companyId) query.set('companyId', String(params.companyId));
    if (params?.finishedItemId) query.set('finishedItemId', String(params.finishedItemId));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<BomHeader[]>>(`/web/bom-headers${qs ? `?${qs}` : ''}`);
  }

  createBomHeader(payload: SaveBomHeaderPayload): Observable<ApiResponse<BomHeader>> {
    return this.api.post<ApiResponse<BomHeader>>('/web/bom-headers', payload);
  }

  updateBomHeader(id: number, payload: SaveBomHeaderPayload): Observable<ApiResponse<BomHeader>> {
    return this.api.put<ApiResponse<BomHeader>>(`/web/bom-headers/${id}`, payload);
  }

  deleteBomHeader(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/bom-headers/${id}`);
  }
}
