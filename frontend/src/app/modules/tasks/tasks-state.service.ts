import { Injectable, inject, signal } from '@angular/core';
import { Observable, finalize, map, tap } from 'rxjs';
import { ApiService } from '../../services/api.service';

export interface TaskRow {
  id: number;
  taskId: number;
  taskName: string;
  taskTypeId: number | null;
  taskTypeName: string;
  taskStatusId: number | null;
  taskStatusName: string;
  description: string;
  taskStartDate: string;
  taskStartDateDisplay: string;
  toUserId: number | null;
  toUserName: string;
  actionRequired: string;
  createdById: number | null;
  createdByName: string;
  createdAt: string;
  createdDate: string;
}

export interface SaveTaskPayload {
  taskName: string;
  taskStatusId: number | null;
  taskStatusName: string;
  description: string;
  taskStartDate: string;
  toUserId: number | null;
  toUserName: string;
}

export interface TaskPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: TaskPagination;
}

@Injectable({ providedIn: 'root' })
export class TasksStateService {
  private readonly api = inject(ApiService);

  readonly tasks = signal<TaskRow[]>([]);
  readonly pagination = signal<TaskPagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  readonly loading = signal(false);
  readonly leadTasks = signal<TaskRow[]>([]);
  readonly leadTasksPagination = signal<TaskPagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  readonly leadTasksLoading = signal(false);

  loadTasks(
    opts:
      | string
      | { search?: string; taskStatusId?: number | null; isFollow?: number | null; page?: number; limit?: number } = ''
  ): Observable<TaskRow[]> {
    this.loading.set(true);
    const normalized = typeof opts === 'string' ? { search: opts } : opts || {};
    const page = Math.max(1, Number(normalized.page) || 1);
    const limit = Math.max(1, Number(normalized.limit) || 10);
    const params: Record<string, string> = {
      page: String(page),
      limit: String(limit),
    };
    if (normalized.search?.trim()) {
      params['search'] = normalized.search.trim();
    }
    if (normalized.taskStatusId) {
      params['taskStatusId'] = String(normalized.taskStatusId);
    }
    if (normalized.isFollow === 0 || normalized.isFollow === 1) {
      params['isFollow'] = String(normalized.isFollow);
    }

    return this.api.get<ApiResponse<TaskRow[]>>('/shared/tasks', params).pipe(
      tap((res) => {
        const rows = res.data ?? [];
        this.tasks.set(rows);
        if (res.pagination) {
          this.pagination.set(res.pagination);
        } else {
          this.pagination.set({
            page,
            limit,
            total: rows.length,
            totalPages: Math.max(1, Math.ceil(rows.length / limit)),
          });
        }
      }),
      map((res) => res.data ?? []),
      finalize(() => this.loading.set(false))
    );
  }

  loadTasksByLead(
    leadId: number,
    opts:
      | string
      | { search?: string; isFollow?: number | null; page?: number; limit?: number } = ''
  ): Observable<TaskRow[]> {
    this.leadTasksLoading.set(true);
    const normalized = typeof opts === 'string' ? { search: opts } : opts || {};
    const page = Math.max(1, Number(normalized.page) || 1);
    const limit = Math.max(1, Number(normalized.limit) || 10);
    const params: Record<string, string> = {
      leadId: String(leadId),
      page: String(page),
      limit: String(limit),
    };
    if (normalized.search?.trim()) {
      params['search'] = normalized.search.trim();
    }
    if (normalized.isFollow === 0 || normalized.isFollow === 1) {
      params['isFollow'] = String(normalized.isFollow);
    }

    return this.api.get<ApiResponse<TaskRow[]>>('/shared/tasks/lead-tasks', params).pipe(
      tap((res) => {
        const rows = res.data ?? [];
        this.leadTasks.set(rows);
        if (res.pagination) {
          this.leadTasksPagination.set(res.pagination);
        } else {
          this.leadTasksPagination.set({
            page,
            limit,
            total: rows.length,
            totalPages: Math.max(1, Math.ceil(rows.length / limit)),
          });
        }
      }),
      map((res) => res.data ?? []),
      finalize(() => this.leadTasksLoading.set(false))
    );
  }

  setTasks(rows: TaskRow[]): void {
    this.tasks.set([...rows]);
  }

  createTask(payload: SaveTaskPayload): Observable<TaskRow> {
    return this.api.post<ApiResponse<TaskRow>>('/shared/tasks', payload).pipe(
      map((res) => res.data),
      tap((created) => {
        if (created) {
          this.tasks.update((list) => [created, ...list]);
        }
      })
    );
  }

  updateTask(taskId: number, payload: SaveTaskPayload): Observable<TaskRow> {
    return this.api.put<ApiResponse<TaskRow>>(`/shared/tasks/${taskId}`, payload).pipe(
      map((res) => res.data),
      tap((updated) => {
        if (updated) {
          this.tasks.update((list) =>
            list.map((item) => (item.taskId === taskId ? updated : item))
          );
          this.leadTasks.update((list) =>
            list.map((item) => (item.taskId === taskId ? updated : item))
          );
        }
      })
    );
  }

  deleteTask(taskId: number): Observable<void> {
    return this.api.delete<ApiResponse<unknown>>(`/shared/tasks/${taskId}`).pipe(
      map(() => undefined),
      tap(() => {
        this.tasks.update((list) => list.filter((item) => item.taskId !== taskId));
        this.leadTasks.update((list) => list.filter((item) => item.taskId !== taskId));
      })
    );
  }
}
