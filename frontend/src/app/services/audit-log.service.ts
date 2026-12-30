import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { AuditLog, SaveAuditLogPayload } from '../models/audit-log.model';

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
export class AuditLogService {
  private readonly api = inject(ApiService);

  getAuditLogs(params?: {
    search?: string;
    entityType?: string;
    action?: string;
    status?: 'all' | 'active' | 'inactive';
    companyId?: number | null;
    userId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<AuditLog[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.entityType?.trim()) query.set('entityType', params.entityType.trim());
    if (params?.action?.trim()) query.set('action', params.action.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.companyId) query.set('companyId', String(params.companyId));
    if (params?.userId) query.set('userId', String(params.userId));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<AuditLog[]>>(`/web/audit-logs${qs ? `?${qs}` : ''}`);
  }

  createAuditLog(payload: SaveAuditLogPayload): Observable<ApiResponse<AuditLog>> {
    return this.api.post<ApiResponse<AuditLog>>('/web/audit-logs', payload);
  }

  updateAuditLog(id: number, payload: SaveAuditLogPayload): Observable<ApiResponse<AuditLog>> {
    return this.api.put<ApiResponse<AuditLog>>(`/web/audit-logs/${id}`, payload);
  }

  deleteAuditLog(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/audit-logs/${id}`);
  }
}
