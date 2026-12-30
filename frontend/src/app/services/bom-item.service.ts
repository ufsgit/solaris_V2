import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { BomItem, SaveBomItemPayload } from '../models/bom-item.model';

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
export class BomItemService {
  private readonly api = inject(ApiService);

  getBomItems(params?: {
    search?: string;
    status?: 'all' | 'active' | 'inactive';
    bomId?: number | null;
    rawItemId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<BomItem[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.bomId) query.set('bomId', String(params.bomId));
    if (params?.rawItemId) query.set('rawItemId', String(params.rawItemId));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<BomItem[]>>(`/web/bom-items${qs ? `?${qs}` : ''}`);
  }

  createBomItem(payload: SaveBomItemPayload): Observable<ApiResponse<BomItem>> {
    return this.api.post<ApiResponse<BomItem>>('/web/bom-items', payload);
  }

  updateBomItem(id: number, payload: SaveBomItemPayload): Observable<ApiResponse<BomItem>> {
    return this.api.put<ApiResponse<BomItem>>(`/web/bom-items/${id}`, payload);
  }

  deleteBomItem(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/bom-items/${id}`);
  }
}
