import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface TaskTypeRecord {
  id: number;
  name: string;
  icon: string | null;
  color: string | null;
  orderBy: number | null;
  statusId: number | null;
  statusName: string | null;
  companyId: number | null;
  companyName: string | null;
  branchId: number | null;
  branchName: string | null;
  departmentId: number | null;
  departmentName: string | null;
  duration: number;
  description: string | null;
  locationTracking: boolean;
  manualCreation: boolean;
  dailyTarget: number;
  monthlyTarget: number;
  statuses?: Array<{ id: number; name: string }>;
  managedStatusIds: number[];
}

export interface TaskTypePayload {
  name: string;
  icon: string | null;
  color: string | null;
  orderBy: number | null;
  statusId: number | null;
  statusName: string | null;
  companyId: number | null;
  companyName: string | null;
  branchId: number | null;
  branchName: string | null;
  departmentId: number | null;
  departmentName: string | null;
  duration: number;
  description: string | null;
  locationTracking: boolean;
  manualCreation: boolean;
  dailyTarget: number;
  monthlyTarget: number;
  statuses: Array<{ id: number; name: string }>;
  managedStatusIds: number[];
}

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

@Injectable({
  providedIn: 'root',
})
export class TaskTypeService {
  private readonly api = inject(ApiService);

  listTaskTypes(params?: {
    search?: string;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<TaskTypeRecord[]>> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.search) query.set('search', params.search);
    const qs = query.toString();
    return this.api.get<ApiResponse<TaskTypeRecord[]>>(
      qs ? `/web/task-type?${qs}` : '/web/task-type'
    );
  }

  getTaskTypeById(id: number): Observable<ApiResponse<TaskTypeRecord>> {
    return this.api.get<ApiResponse<TaskTypeRecord>>(`/web/task-type/${id}`);
  }

  createTaskType(payload: TaskTypePayload): Observable<ApiResponse<{ id: number }>> {
    return this.api.post<ApiResponse<{ id: number }>>('/web/task-type', payload);
  }

  updateTaskType(id: number, payload: TaskTypePayload): Observable<ApiResponse<unknown>> {
    return this.api.put<ApiResponse<unknown>>(`/web/task-type/${id}`, payload);
  }

  deleteTaskType(id: number): Observable<ApiResponse<unknown>> {
    return this.api.delete<ApiResponse<unknown>>(`/web/task-type/${id}`);
  }
}
