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

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private readonly api = inject(ApiService);

  getBranches(): Observable<ApiResponse<BranchOption[]>> {
    return this.api.get<ApiResponse<BranchOption[]>>('/departments/branches');
  }

  getDepartments(search?: string): Observable<ApiResponse<DepartmentItem[]>> {
    const query: Record<string, string> = {};
    if (search?.trim()) {
      query['search'] = search.trim();
    }
    return this.api.get<ApiResponse<DepartmentItem[]>>('/departments', query);
  }

  getDepartmentById(id: number): Observable<ApiResponse<DepartmentItem>> {
    return this.api.get<ApiResponse<DepartmentItem>>(`/departments/${id}`);
  }

  createDepartment(
    payload: SaveDepartmentPayload
  ): Observable<ApiResponse<DepartmentItem>> {
    return this.api.post<ApiResponse<DepartmentItem>>('/departments', payload);
  }

  updateDepartment(
    id: number,
    payload: SaveDepartmentPayload
  ): Observable<ApiResponse<DepartmentItem>> {
    return this.api.put<ApiResponse<DepartmentItem>>(`/departments/${id}`, payload);
  }

  deleteDepartment(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/departments/${id}`);
  }

  getDepartmentCustomFields(
    id: number
  ): Observable<ApiResponse<DepartmentCustomFieldsData>> {
    return this.api.get<ApiResponse<DepartmentCustomFieldsData>>(
      `/departments/${id}/custom-fields`
    );
  }

  saveDepartmentCustomFields(
    id: number,
    selections: DepartmentCustomFieldSelection[]
  ): Observable<ApiResponse<DepartmentCustomFieldsData>> {
    return this.api.put<ApiResponse<DepartmentCustomFieldsData>>(
      `/departments/${id}/custom-fields`,
      { selections }
    );
  }
}
