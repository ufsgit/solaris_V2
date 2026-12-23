import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnInit, SimpleChanges, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Lead } from '../../../lead.model';
import {
  DataTableComponent,
  TableColumn,
} from '../../../../../shared/components/data-table/data-table.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../../../shared/components/dropdown/dropdown.component';
import {
  CreateTaskComponent,
  CreateTaskFormValue,
} from '../../../../tasks/create-task/create-task.component';
import { TasksStateService } from '../../../../tasks/tasks-state.service';
import { TaskFollowupComponent } from '../../../../tasks/task-followup/task-followup.component';
import { ConfirmModalComponent } from '../../../../../shared/components/confirm-modal/confirm-modal.component';

@Component({
  selector: 'app-lead-tasks-tab',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, DropdownComponent, CreateTaskComponent, TaskFollowupComponent, ConfirmModalComponent],
  template: `
    <section class="tab-card">
      <div class="section-head">
        <div class="head-left">
          <div class="head-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <div>
            <h2>Lead Tasks</h2>
            <p>Assigned follow-ups and action items for {{ lead.leadName }}</p>
          </div>
        </div>

        <button type="button" class="create-task-btn" (click)="openCreateTask()">
          + Created Task
        </button>
      </div>

      <app-data-table
        [columns]="columns"
        [rows]="taskRows()"
        [loading]="loading()"
        emptyText="No tasks found."
        [showPagination]="true"
        [page]="currentPage()"
        [limit]="limit"
        [total]="totalTasks()"
        [totalPages]="totalPages()"
        (pageChange)="goToPage($event)"
        (rowClick)="openFollowup($any($event))"
      >
        <div table-toolbar class="toolbar-top">
          <div class="filter-controls" style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">
            <div class="search-field" style="position: relative; flex: 1; min-width: 220px;">
              <input
                type="text"
                placeholder="Search assigned user, status"
                [ngModel]="searchQuery()"
                (ngModelChange)="onSearchChange($event)"
                style="width: 100%; padding: 8px 32px 8px 12px; border: 1px solid var(--color-border, #dbe2ea); border-radius: 8px;"
              />
              @if (searchQuery()) {
                <button
                  type="button"
                  (click)="onSearchChange('')"
                  style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); border: none; background: transparent; cursor: pointer;"
                >
                  ×
                </button>
              }
            </div>
            <div style="min-width: 200px;">
              <app-dropdown
                [staticOptions]="followFilterOptions"
                placeholder="Filter Follow-up"
                [selectedItems]="selectedFollow()"
                (selectionChange)="onFollowFilterChange($event)"
              />
            </div>
          </div>
        </div>

        <ng-template #actions let-row>
            <div class="row-actions">
              <button
                type="button"
                class="action-chip-btn edit"
                (click)="$event.stopPropagation(); openEdit(row)"
                title="Edit task"
                aria-label="Edit task"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                </svg>
                <span>Edit</span>
              </button>
              <button
                type="button"
                class="action-chip-btn danger"
                (click)="$event.stopPropagation(); confirmDelete(row)"
                title="Delete task"
                aria-label="Delete task"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
                </svg>
                <span>Delete</span>
              </button>
            </div>
          </ng-template>
        </app-data-table>
    </section>

    <app-create-task
      [isOpen]="isCreateTaskOpen()"
      [leadId]="lead.id"
      [leadName]="lead.leadName"
      [task]="editingTask()"
      (closed)="closeCreateTask()"
      (created)="handleTaskCreated($event)"
    ></app-create-task>

    <app-confirm-modal
      [open]="!!deletingTask()"
      title="Delete Task"
      [message]="'Are you sure you want to delete ' + (deletingTask()?.taskName || 'this task') + '?'"
      confirmLabel="Delete"
      confirmVariant="danger"
      [loading]="deleting()"
      (cancel)="deletingTask.set(null)"
      (confirm)="executeDelete()"
    />

    <app-task-followup
      [open]="!!followupTask()"
      [task]="followupTask()"
      (close)="followupTask.set(null)"
      (saved)="onFollowupSaved()"
    />
  `,
  styles: [
    `
      .tab-card {
        background: var(--color-surface, #ffffff);
        border: 1px solid var(--color-border, #e2e8f0);
        border-radius: 10px;
        padding: 1.35rem 1.5rem;
      }
      .section-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.85rem;
        margin-bottom: 1.1rem;
        flex-wrap: wrap;
      }
      .head-left {
        display: flex;
        align-items: center;
        gap: 0.85rem;
      }
      .create-task-btn {
        height: 34px;
        padding: 0 0.95rem;
        border: none;
        border-radius: 8px;
        background: var(--color-primary, #2563eb);
        color: #ffffff;
        font-size: 0.8rem;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.15s ease;
      }
      .create-task-btn:hover {
        background: var(--color-primary-hover, #1d4ed8);
      }
      .head-icon {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        background: var(--color-primary-soft, #eef2ff);
        color: var(--color-primary, #4f46e5);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .head-icon svg {
        width: 18px;
        height: 18px;
      }
      .section-head h2 {
        margin: 0;
        font-size: 0.92rem;
        font-weight: 700;
        color: var(--color-text, #0f172a);
      }
      .section-head p {
        margin: 0.15rem 0 0;
        font-size: 0.76rem;
        color: var(--color-text-muted, #64748b);
      }
      .task-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.9rem 1.1rem;
        border: 1px solid var(--color-border, #e2e8f0);
        border-radius: 8px;
        background: var(--color-surface-subtle, #f8fafc);
        flex-wrap: wrap;
      }
      .task-badge {
        display: inline-block;
        background: var(--color-primary-soft, #eef2ff);
        color: var(--color-primary, #4f46e5);
        font-size: 0.68rem;
        font-weight: 700;
        padding: 0.15rem 0.5rem;
        border-radius: 5px;
        margin-right: 0.55rem;
      }
      .task-title {
        font-size: 0.84rem;
        font-weight: 700;
        color: var(--color-text, #0f172a);
      }
      .task-notes {
        margin: 0.3rem 0 0;
        font-size: 0.76rem;
        color: var(--color-text-muted, #475569);
      }
      .task-meta {
        display: flex;
        align-items: center;
        gap: 1.15rem;
        font-size: 0.76rem;
        color: var(--color-text-muted, #64748b);
      }
      .empty-box {
        border: 1px dashed var(--color-border-hover, #cbd5e1);
        border-radius: 8px;
        background: var(--color-surface-subtle, #f8fafc);
        padding: 2.25rem 1rem;
        text-align: center;
      }
      .empty-icon {
        width: 38px;
        height: 38px;
        margin: 0 auto 0.6rem;
        border-radius: 9999px;
        background: var(--color-primary-soft, #e0e7ff);
        color: var(--color-primary, #4f46e5);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .empty-icon svg {
        width: 18px;
        height: 18px;
      }
      .empty-title {
        margin: 0;
        font-size: 0.84rem;
        font-weight: 600;
        color: var(--color-text, #1e293b);
      }
      .empty-sub {
        margin: 0.25rem 0 0;
        font-size: 0.75rem;
        color: var(--color-text-muted, #64748b);
      }
      .row-actions {
        display: inline-flex;
        align-items: center;
        justify-content: flex-end;
        gap: 6px;
        white-space: nowrap;
      }
      .action-chip-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 5px 10px;
        border-radius: 8px;
        border: 1px solid var(--color-border, #e2e8f0);
        background: var(--color-surface-subtle, #ffffff);
        font-size: 12px;
        font-weight: 600;
        color: var(--color-text, #334155);
        cursor: pointer;
        transition: background-color 0.14s, border-color 0.14s, color 0.14s;
      }
      .action-chip-btn svg {
        width: 14px;
        height: 14px;
        flex-shrink: 0;
      }
      .action-chip-btn.edit:hover {
        background: var(--color-surface-muted, #f8fafc);
        border-color: var(--color-border-hover, #cbd5e1);
        color: var(--color-text, #0f172a);
      }
      .action-chip-btn.danger {
        color: var(--color-error-text, #dc2626);
      }
      .action-chip-btn.danger:hover {
        background: var(--color-error-soft, #fef2f2);
        border-color: rgba(239, 68, 68, 0.35);
      }
    `,
  ],
})
export class LeadTasksTabComponent implements OnInit, OnChanges {
  private readonly tasksState = inject(TasksStateService);

  @Input({ required: true }) lead!: Lead;

  readonly isCreateTaskOpen = signal(false);
  readonly editingTask = signal<any>(null);
  readonly deletingTask = signal<any>(null);
  readonly deleting = signal(false);
  readonly followupTask = signal<any>(null);

  openEdit(row: any): void {
    this.editingTask.set(row);
    this.isCreateTaskOpen.set(true);
  }

  closeCreateTask(): void {
    this.isCreateTaskOpen.set(false);
    this.editingTask.set(null);
  }

  confirmDelete(row: any): void {
    this.deletingTask.set(row);
  }

  executeDelete(): void {
    const target = this.deletingTask();
    if (!target?.taskId) return;
    this.deleting.set(true);
    this.tasksState.deleteTask(target.taskId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deletingTask.set(null);
      },
      error: () => {
        this.deleting.set(false);
      },
    });
  }

  openFollowup(row: any): void {
    this.followupTask.set(row);
  }

  onFollowupSaved(): void {
    this.loadLeadTasks();
  }
  readonly loading = this.tasksState.leadTasksLoading;
  readonly pagination = this.tasksState.leadTasksPagination;
  readonly searchQuery = signal('');
  readonly followFilterOptions: SingleDropdownOption[] = [
    { id: -1, label: 'All' },
    { id: 0, label: 'Not Follow-up (0)' },
    { id: 1, label: 'Follow-up (1)' },
  ];
  readonly selectedFollow = signal<SingleDropdownOption[]>([
    { id: 1, label: 'Follow-up (1)' },
  ]);
  readonly isFollowFilter = signal<number | null>(1);
  readonly page = signal(1);
  readonly limit = 10;

  readonly totalTasks = computed(() => this.pagination().total);
  readonly totalPages = computed(() => this.pagination().totalPages);
  readonly currentPage = computed(() => Math.min(this.page(), this.totalPages()));

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'taskTypeName', label: 'Task Type' },
    { key: 'actionRequiredDisplay', label: 'Action Required' },
    { key: 'taskStatusDisplay', label: 'Task Status Name', type: 'badge' },
    { key: 'createdDate', label: 'Created Date' },
  ];

  readonly taskRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.currentPage() - 1) * this.limit;
    return this.tasksState.leadTasks().map((t, idx) => ({
      ...t,
      rowNo: start + idx + 1,
      actionRequiredDisplay: t.actionRequired,
      taskStatusDisplay: t.taskStatusName,
    }));
  });

  goToPage(p: number): void {
    const next = Math.min(this.totalPages(), Math.max(1, p));
    if (next === this.page()) return;
    this.page.set(next);
    this.loadLeadTasks();
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.page.set(1);
    this.loadLeadTasks();
  }

  onFollowFilterChange(items: SingleDropdownOption[]): void {
    const picked = items[0] ?? this.followFilterOptions[0];
    this.selectedFollow.set([picked]);
    this.isFollowFilter.set(picked.id === 0 || picked.id === 1 ? picked.id : null);
    this.page.set(1);
    this.loadLeadTasks();
  }

  ngOnInit(): void {
    this.loadLeadTasks();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['lead'] && !changes['lead'].firstChange) {
      this.page.set(1);
      this.loadLeadTasks();
    }
  }

  private loadLeadTasks(): void {
    if (!this.lead?.id) return;
    this.tasksState
      .loadTasksByLead(this.lead.id, {
        search: this.searchQuery(),
        isFollow: this.isFollowFilter(),
        page: this.page(),
        limit: this.limit,
      })
      .subscribe();
  }

  openCreateTask(): void {
    this.editingTask.set(null);
    this.isCreateTaskOpen.set(true);
  }

  handleTaskCreated(formValue: CreateTaskFormValue): void {
    const target = this.editingTask();
    if (target?.taskId) {
      this.tasksState.updateTask(target.taskId, formValue).subscribe({
        next: () => {
          this.closeCreateTask();
          this.loadLeadTasks();
        },
      });
      return;
    }

    this.tasksState.createTask(formValue).subscribe({
      next: () => {
        this.closeCreateTask();
        this.page.set(1);
        this.loadLeadTasks();
      },
    });
  }
}
