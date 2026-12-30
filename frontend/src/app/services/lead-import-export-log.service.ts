import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  LeadImportExportLog,
  SaveLeadImportExportLogPayload,
} from '../models/lead-import-export-log.model';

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
export class LeadImportExportLogService {
  private readonly api = inject(ApiService);

  getLogs(params?: {
    search?: string;
    type?: '' | 'import' | 'export';
    status?: 'all' | 'active' | 'inactive';
    companyId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<LeadImportExportLog[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.type) query.set('type', params.type);
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.companyId) query.set('companyId', String(params.companyId));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<LeadImportExportLog[]>>(
      `/web/lead-import-export-logs${qs ? `?${qs}` : ''}`
    );
  }

  createLog(
    payload: SaveLeadImportExportLogPayload
  ): Observable<ApiResponse<LeadImportExportLog>> {
    return this.api.post<ApiResponse<LeadImportExportLog>>(
      '/web/lead-import-export-logs',
      payload
    );
  }

  updateLog(
    id: number,
    payload: SaveLeadImportExportLogPayload
  ): Observable<ApiResponse<LeadImportExportLog>> {
    return this.api.put<ApiResponse<LeadImportExportLog>>(
      `/web/lead-import-export-logs/${id}`,
      payload
    );
  }

  deleteLog(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/lead-import-export-logs/${id}`);
  }
}
