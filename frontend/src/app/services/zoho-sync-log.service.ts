import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  SaveZohoSyncLogPayload,
  ZohoSyncLog,
} from '../models/zoho-sync-log.model';

export interface ZohoSyncLogListResponse {
  data: ZohoSyncLog[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable({
  providedIn: 'root',
})
export class ZohoSyncLogService {
  constructor(private api: ApiService) {}

  getZohoSyncLogs(params: {
    search?: string;
    syncStatus?: string;
    entityType?: string;
    active?: string;
    companyId?: number | string;
    page?: number;
    limit?: number;
  } = {}): Observable<ZohoSyncLogListResponse> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.syncStatus && params.syncStatus !== 'ALL') {
      query.set('syncStatus', params.syncStatus);
    }
    if (params.entityType) query.set('entityType', params.entityType);
    if (params.active && params.active !== 'all') query.set('active', params.active);
    if (params.companyId) query.set('companyId', String(params.companyId));
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ZohoSyncLogListResponse>(
      `/web/zoho-sync-logs${qs ? `?${qs}` : ''}`
    );
  }

  getZohoSyncLogById(id: number): Observable<{ data: ZohoSyncLog }> {
    return this.api.get<{ data: ZohoSyncLog }>(`/web/zoho-sync-logs/${id}`);
  }

  createZohoSyncLog(
    payload: SaveZohoSyncLogPayload
  ): Observable<{ data: ZohoSyncLog; message?: string }> {
    return this.api.post<{ data: ZohoSyncLog; message?: string }>(
      '/web/zoho-sync-logs',
      payload
    );
  }

  updateZohoSyncLog(
    id: number,
    payload: Partial<SaveZohoSyncLogPayload>
  ): Observable<{ data: ZohoSyncLog; message?: string }> {
    return this.api.put<{ data: ZohoSyncLog; message?: string }>(
      `/web/zoho-sync-logs/${id}`,
      payload
    );
  }

  deleteZohoSyncLog(id: number): Observable<{ message?: string }> {
    return this.api.delete<{ message?: string }>(`/web/zoho-sync-logs/${id}`);
  }
}
