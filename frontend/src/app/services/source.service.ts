import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { LeadSource, SaveSourcePayload } from '../models/source.model';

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
export class SourceService {
  private readonly api = inject(ApiService);

  getSources(params?: {
    search?: string;
    status?: 'all' | 'active' | 'inactive';
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<LeadSource[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<LeadSource[]>>(`/web/source${qs ? `?${qs}` : ''}`);
  }

  createSource(payload: SaveSourcePayload): Observable<ApiResponse<LeadSource>> {
    return this.api.post<ApiResponse<LeadSource>>('/web/source', payload);
  }

  updateSource(sourceId: number, payload: SaveSourcePayload): Observable<ApiResponse<LeadSource>> {
    return this.api.put<ApiResponse<LeadSource>>(`/web/source/${sourceId}`, payload);
  }

  deleteSource(sourceId: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/source/${sourceId}`);
  }
}
