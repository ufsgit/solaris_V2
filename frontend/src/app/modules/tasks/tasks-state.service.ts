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

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class TasksStateService {
  private readonly api = inject(ApiService);

  readonly tasks = signal<TaskRow[]>([]);
  readonly loading = signal(false);
  readonly leadTasks = signal<TaskRow[]>([]);
  readonly leadTasksLoading = signal(false);

  loadTasks(search = ''): Observable<TaskRow[]> {
    this.loading.set(true);
    const params: Record<string, string> = {};
    if (search.trim()) {
      params['search'] = search.trim();
    }

    return this.api.get<ApiResponse<TaskRow[]>>('/web/tasks', params).pipe(
      map((res) => res.data ?? []),
      tap((rows) => this.tasks.set(rows)),
      finalize(() => this.loading.set(false))
    );
  }

  loadTasksByLead(leadId: number, search = ''): Observable<TaskRow[]> {
    this.leadTasksLoading.set(true);
    const params: Record<string, string> = {};
    if (search.trim()) {
      params['search'] = search.trim();
    }

    return this.api.get<ApiResponse<TaskRow[]>>(`/web/tasks/lead/${leadId}`, params).pipe(
      map((res) => res.data ?? []),
      tap((rows) => this.leadTasks.set(rows)),
      finalize(() => this.leadTasksLoading.set(false))
    );
  }

  setTasks(rows: TaskRow[]): void {
    this.tasks.set([...rows]);
  }

  createTask(payload: SaveTaskPayload): Observable<TaskRow> {
    return this.api.post<ApiResponse<TaskRow>>('/web/tasks', payload).pipe(
      map((res) => res.data),
      tap((created) => {
        if (created) {
          this.tasks.update((list) => [created, ...list]);
        }
      })
    );
  }

  updateTask(taskId: number, payload: SaveTaskPayload): Observable<TaskRow> {
    return this.api.put<ApiResponse<TaskRow>>(`/web/tasks/${taskId}`, payload).pipe(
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
    return this.api.delete<ApiResponse<unknown>>(`/web/tasks/${taskId}`).pipe(
      map(() => undefined),
      tap(() => {
        this.tasks.update((list) => list.filter((item) => item.taskId !== taskId));
        this.leadTasks.update((list) => list.filter((item) => item.taskId !== taskId));
      })
    );
  }
}
