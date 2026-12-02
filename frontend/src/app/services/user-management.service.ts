import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ManagedUser,
  MenuPermissionsMap,
  UserRole,
  UserStatus,
  UserSummaryData,
} from '../models/user-management.model';
import { ApiService } from './api.service';

export interface SaveUserPayload {
  fullName: string;
  username: string;
  email: string;
  phone?: string;
  password?: string;
  role: UserRole;
  department: string;
  branch: string;
  status: UserStatus;
  companyCode?: string | null;
}

export interface UserLookupsData {
  branches: string[];
  departments: string[];
}

export interface UserPermissionsResponse {
  userId: number | string;
  fullName: string;
  menuPermissions: MenuPermissionsMap;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class UserManagementService {
  private readonly api = inject(ApiService);

  getUsers(): Observable<ApiResponse<ManagedUser[]>> {
    return this.api.get<ApiResponse<ManagedUser[]>>('/users');
  }

  getUserById(userId: number | string): Observable<ApiResponse<ManagedUser>> {
    return this.api.get<ApiResponse<ManagedUser>>(`/users/${userId}`);
  }

  getUserPermissions(
    userId: number | string
  ): Observable<ApiResponse<UserPermissionsResponse>> {
    return this.api.get<ApiResponse<UserPermissionsResponse>>(
      `/users/${userId}/permissions`
    );
  }

  getLookups(): Observable<ApiResponse<UserLookupsData>> {
    return this.api.get<ApiResponse<UserLookupsData>>('/users/lookups');
  }

  /**
   * Single unified API call powering both the KPI summary cards
   * and the role filter pill counts.
   */
  getUserSummary(): Observable<ApiResponse<UserSummaryData>> {
    return this.api.get<ApiResponse<UserSummaryData>>('/users/summary');
  }

  createUser(payload: SaveUserPayload): Observable<ApiResponse<ManagedUser>> {
    return this.api.post<ApiResponse<ManagedUser>>('/users', payload);
  }

  updateUser(
    userId: number | string,
    payload: SaveUserPayload
  ): Observable<ApiResponse<ManagedUser>> {
    return this.api.put<ApiResponse<ManagedUser>>(`/users/${userId}`, payload);
  }

  updateUserStatus(
    userId: number | string,
    status: UserStatus
  ): Observable<ApiResponse<ManagedUser>> {
    return this.api.patch<ApiResponse<ManagedUser>>(`/users/${userId}/status`, {
      status,
    });
  }

  updateUserPermissions(
    userId: number | string,
    menuPermissions: MenuPermissionsMap
  ): Observable<ApiResponse<UserPermissionsResponse>> {
    return this.api.put<ApiResponse<UserPermissionsResponse>>(
      `/users/${userId}/permissions`,
      { menuPermissions }
    );
  }

  deleteUser(userId: number | string): Observable<{ success: boolean; message?: string }> {
    return this.api.delete<{ success: boolean; message?: string }>(
      `/users/${userId}`
    );
  }
}
