import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ManagedUser,
  MenuPermissionsMap,
  UserRole,
  UserStatus,
  UserSummaryData,
  UserTypeOption,
} from '../models/user-management.model';
import { ApiService } from './api.service';

export interface SaveUserPayload {
  fullName: string;
  username: string;
  email: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
  companyName?: string;
  userTypeId?: number | null;
  userTypeName?: string;
  teamMembers?: number[];
  role: UserRole;
  department: string;
  branch: string;
  status: UserStatus;
  workStatusId?: number | null;
  companyCode?: string | null;
}

export interface UserLookupsData {
  companies: string[];
  branches: string[];
  departments: string[];
  userTypes: UserTypeOption[];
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
    return this.api.get<ApiResponse<ManagedUser[]>>('/web/users');
  }

  getUserById(userId: number | string): Observable<ApiResponse<ManagedUser>> {
    return this.api.get<ApiResponse<ManagedUser>>(`/web/users/${userId}`);
  }

  getUserPermissions(
    userId: number | string
  ): Observable<ApiResponse<UserPermissionsResponse>> {
    return this.api.get<ApiResponse<UserPermissionsResponse>>(
      `/web/users/${userId}/permissions`
    );
  }

  getLookups(): Observable<ApiResponse<UserLookupsData>> {
    return this.api.get<ApiResponse<UserLookupsData>>('/web/users/lookups');
  }

  /**
   * Single unified API call powering both the KPI summary cards
   * and the role filter pill counts.
   */
  getUserSummary(): Observable<ApiResponse<UserSummaryData>> {
    return this.api.get<ApiResponse<UserSummaryData>>('/web/users/summary');
  }

  createUser(payload: SaveUserPayload): Observable<ApiResponse<ManagedUser>> {
    return this.api.post<ApiResponse<ManagedUser>>('/web/users', payload);
  }

  updateUser(
    userId: number | string,
    payload: SaveUserPayload
  ): Observable<ApiResponse<ManagedUser>> {
    return this.api.put<ApiResponse<ManagedUser>>(`/web/users/${userId}`, payload);
  }

  updateUserStatus(
    userId: number | string,
    status: UserStatus
  ): Observable<ApiResponse<ManagedUser>> {
    return this.api.patch<ApiResponse<ManagedUser>>(`/web/users/${userId}/status`, {
      status,
    });
  }

  updateUserWorkStatus(
    userId: number | string,
    workStatusId: number
  ): Observable<ApiResponse<ManagedUser>> {
    return this.api.patch<ApiResponse<ManagedUser>>(`/web/users/${userId}/work-status`, {
      workStatusId,
    });
  }

  updateUserPermissions(
    userId: number | string,
    menuPermissions: MenuPermissionsMap
  ): Observable<ApiResponse<UserPermissionsResponse>> {
    return this.api.put<ApiResponse<UserPermissionsResponse>>(
      `/web/users/${userId}/permissions`,
      { menuPermissions }
    );
  }

  deleteUser(userId: number | string): Observable<{ success: boolean; message?: string }> {
    return this.api.delete<{ success: boolean; message?: string }>(
      `/web/users/${userId}`
    );
  }
}
