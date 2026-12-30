import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  SaveUserWarehousePermissionPayload,
  UserWarehousePermission,
} from '../models/user-warehouse-permission.model';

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
export class UserWarehousePermissionService {
  private readonly api = inject(ApiService);

  getPermissions(params?: {
    userId?: number | null;
    warehouseId?: number | null;
    status?: 'all' | 'active' | 'inactive';
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<UserWarehousePermission[]>> {
    const query = new URLSearchParams();
    if (params?.userId) query.set('userId', String(params.userId));
    if (params?.warehouseId) query.set('warehouseId', String(params.warehouseId));
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<UserWarehousePermission[]>>(
      `/web/user-warehouse-permissions${qs ? `?${qs}` : ''}`
    );
  }

  createPermission(
    payload: SaveUserWarehousePermissionPayload
  ): Observable<ApiResponse<UserWarehousePermission>> {
    return this.api.post<ApiResponse<UserWarehousePermission>>(
      '/web/user-warehouse-permissions',
      payload
    );
  }

  updatePermission(
    id: number,
    payload: SaveUserWarehousePermissionPayload
  ): Observable<ApiResponse<UserWarehousePermission>> {
    return this.api.put<ApiResponse<UserWarehousePermission>>(
      `/web/user-warehouse-permissions/${id}`,
      payload
    );
  }

  deletePermission(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/user-warehouse-permissions/${id}`);
  }
}
