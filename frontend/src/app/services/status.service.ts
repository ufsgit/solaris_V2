import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  SaveStatusPayload,
  StatusItem,
  StatusLookups,
} from '../models/status.model';
import { ApiService } from './api.service';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class StatusService {
  private readonly api = inject(ApiService);

  getStatuses(params?: {
    search?: string;
    viewInId?: number | null;
    statusTypeId?: number | null;
    isActive?: boolean | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<StatusItem[]>> {
    const query: Record<string, string | number | boolean> = {};
    if (params?.search?.trim()) query['search'] = params.search.trim();
    if (params?.viewInId) query['viewInId'] = params.viewInId;
    if (params?.statusTypeId) query['statusTypeId'] = params.statusTypeId;
    if (params?.isActive !== null && params?.isActive !== undefined) {
      query['isActive'] = params.isActive;
    }
    if (params?.page) query['page'] = params.page;
    if (params?.limit) query['limit'] = params.limit;
    return this.api.get<ApiResponse<StatusItem[]>>('/web/status', query);
  }

  getLookups(): Observable<ApiResponse<StatusLookups>> {
    return this.api.get<ApiResponse<StatusLookups>>('/web/status/lookups');
  }

  createStatus(payload: SaveStatusPayload): Observable<ApiResponse<StatusItem>> {
    return this.api.post<ApiResponse<StatusItem>>('/web/status', payload);
  }

  updateStatus(
    statusId: number,
    payload: SaveStatusPayload
  ): Observable<ApiResponse<StatusItem>> {
    return this.api.put<ApiResponse<StatusItem>>(`/web/status/${statusId}`, payload);
  }

  toggleStatusActive(
    statusId: number,
    isActive: boolean
  ): Observable<ApiResponse<StatusItem>> {
    return this.api.patch<ApiResponse<StatusItem>>(`/web/status/${statusId}/active`, {
      isActive,
    });
  }

  deleteStatus(statusId: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/status/${statusId}`);
  }
}
