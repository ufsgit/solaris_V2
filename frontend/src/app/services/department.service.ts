import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  BranchOption,
  DepartmentCustomFieldSelection,
  DepartmentCustomFieldsData,
  DepartmentItem,
  SaveDepartmentPayload,
} from '../models/department.model';
import { ApiService } from './api.service';

export interface DepartmentPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedDepartmentsResponse {
  success: boolean;
  data: DepartmentItem[];
  pagination: DepartmentPagination;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private readonly api = inject(ApiService);

  getBranches(): Observable<ApiResponse<BranchOption[]>> {
    return this.api.get<ApiResponse<BranchOption[]>>('/web/departments/branches');
  }

  getDepartments(search?: string): Observable<ApiResponse<DepartmentItem[]>> {
    const query: Record<string, string> = {};
    if (search?.trim()) {
      query['search'] = search.trim();
    }
    return this.api.get<ApiResponse<DepartmentItem[]>>('/web/departments', query);
  }

  getDepartmentsPaginated(
    search = '',
    page = 1,
    limit = 10
  ): Observable<PaginatedDepartmentsResponse> {
    const query: Record<string, string> = {
      page: String(page),
      limit: String(limit),
    };
    if (search.trim()) {
      query['search'] = search.trim();
    }
    return this.api.get<PaginatedDepartmentsResponse>('/web/departments', query);
  }

  getDepartmentById(id: number): Observable<ApiResponse<DepartmentItem>> {
    return this.api.get<ApiResponse<DepartmentItem>>(`/web/departments/${id}`);
  }

  createDepartment(
    payload: SaveDepartmentPayload
  ): Observable<ApiResponse<DepartmentItem>> {
    return this.api.post<ApiResponse<DepartmentItem>>('/web/departments', payload);
  }

  updateDepartment(
    id: number,
    payload: SaveDepartmentPayload
  ): Observable<ApiResponse<DepartmentItem>> {
    return this.api.put<ApiResponse<DepartmentItem>>(`/web/departments/${id}`, payload);
  }

  deleteDepartment(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/departments/${id}`);
  }

  getDepartmentCustomFields(
    id: number
  ): Observable<ApiResponse<DepartmentCustomFieldsData>> {
    return this.api.get<ApiResponse<DepartmentCustomFieldsData>>(
      `/web/departments/${id}/custom-fields`
    );
  }

  saveDepartmentCustomFields(
    id: number,
    selections: DepartmentCustomFieldSelection[]
  ): Observable<ApiResponse<DepartmentCustomFieldsData>> {
    return this.api.put<ApiResponse<DepartmentCustomFieldsData>>(
      `/web/departments/${id}/custom-fields`,
      { selections }
    );
  }
}
