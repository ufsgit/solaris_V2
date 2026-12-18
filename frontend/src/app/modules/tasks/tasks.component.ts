import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterOutlet } from '@angular/router';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { AlertService } from '../../services/alert.service';
import {
  DataTableComponent,
  TableColumn,
} from '../../shared/components/data-table/data-table.component';
import {
  CreateTaskComponent,
  CreateTaskFormValue,
} from './create-task/create-task.component';
import { TaskRow, TasksStateService } from './tasks-state.service';
import { TaskFollowupComponent } from './task-followup/task-followup.component';

export type { TaskRow } from './tasks-state.service';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterOutlet,
    AppNavbarComponent,
    DataTableComponent,
    CreateTaskComponent,
    TaskFollowupComponent,
  ],
  templateUrl: './tasks.component.html',
  styleUrl: './tasks.component.scss',
})
export class TasksComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly tasksState = inject(TasksStateService);
  private readonly alertService = inject(AlertService);

  @Input() showNavbar = true;
  @Input() initialTasks: TaskRow[] | null = null;

  @Output() readonly taskUpdated = new EventEmitter<TaskRow>();
  @Output() readonly taskDeleted = new EventEmitter<TaskRow>();

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: 'No.' },
    { key: 'leadName', label: 'Lead Name' },
    { key: 'taskName', label: 'Task' },
    { key: 'taskTypeName', label: 'Task Type' },
    { key: 'taskStatusDisplay', label: 'Status', type: 'badge' },
    { key: 'toUserName', label: 'Staff' },
  ];

  readonly tasks = this.tasksState.tasks;
  readonly loading = this.tasksState.loading;
  readonly saving = signal(false);
  readonly searchQuery = signal('');
  readonly page = signal(1);
  readonly limit = 10;

  readonly isTaskModalOpen = signal(false);
  readonly editingTask = signal<TaskRow | null>(null);
  readonly taskPendingDelete = signal<TaskRow | null>(null);

  readonly filteredTasks = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return this.tasks();
    return this.tasks().filter(
      (t) =>
        t.taskName.toLowerCase().includes(q) ||
        t.actionRequired.toLowerCase().includes(q) ||
        t.toUserName.toLowerCase().includes(q) ||
        t.taskStatusName.toLowerCase().includes(q)
    );
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredTasks().length / this.limit))
  );

  readonly pagedTasks = computed(() => {
    const start = (this.page() - 1) * this.limit;
    return this.filteredTasks()
      .slice(start, start + this.limit)
      .map((row, idx) => ({
        ...row,
        rowNo: start + idx + 1,
        actionRequiredDisplay: row.toUserName || row.actionRequired || '—',
        taskStatusDisplay: row.taskStatusName || 'Pending',
        taskStatusDisplayVariant: this.getStatusVariant(row.taskStatusName),
      }));
  });

  readonly followupTask = signal<TaskRow | null>(null);

  openFollowup(row: TaskRow): void {
    this.followupTask.set(row);
  }

  closeFollowup(): void {
    this.followupTask.set(null);
  }

  onFollowupSaved(): void {
    this.tasksState.loadTasks().subscribe();
  }

  ngOnInit(): void {
    if (this.initialTasks) {
      this.tasksState.setTasks(this.initialTasks);
    } else {
      this.tasksState.loadTasks().subscribe();
    }
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.page.set(1);
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
  }

  openCreateTask(): void {
    const currentUrl =
      this.router.url && !this.router.url.startsWith('/tasks/add-task')
        ? this.router.url
        : '/tasks';
    void this.router.navigate(['/tasks/add-task'], {
      state: { returnUrl: currentUrl },
    });
  }

  openEdit(task: TaskRow): void {
    this.editingTask.set(task);
    this.isTaskModalOpen.set(true);
  }

  closeTaskModal(): void {
    this.isTaskModalOpen.set(false);
    this.editingTask.set(null);
  }

  handleTaskSaved(payload: CreateTaskFormValue): void {
    const target = this.editingTask();
    this.saving.set(true);

    if (target) {
      this.tasksState
        .updateTask(target.taskId, payload)
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: (updated) => {
            this.taskUpdated.emit(updated);
            this.isTaskModalOpen.set(false);
            this.editingTask.set(null);
            void this.alertService.success(`Task "${updated.taskName}" updated.`);
          },
        });
    } else {
      this.tasksState
        .createTask(payload)
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: (created) => {
            this.isTaskModalOpen.set(false);
            this.editingTask.set(null);
            void this.alertService.success(`Task "${created.taskName}" created.`);
          },
        });
    }
  }

  confirmDelete(task: TaskRow): void {
    this.taskPendingDelete.set(task);
  }

  cancelDelete(): void {
    this.taskPendingDelete.set(null);
  }

  deleteConfirmed(): void {
    const target = this.taskPendingDelete();
    if (!target) return;

    this.saving.set(true);
    this.tasksState
      .deleteTask(target.taskId)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.taskDeleted.emit(target);
          this.taskPendingDelete.set(null);
          void this.alertService.success('Task deleted.');
        },
      });
  }

  private getStatusVariant(status: string): string {
    const lower = (status || '').toLowerCase();
    if (
      lower.includes('completed') ||
      lower.includes('won') ||
      lower.includes('received') ||
      lower.includes('issued') ||
      lower.includes('done')
    ) {
      return 'success';
    }
    if (lower.includes('pending') || lower.includes('progress')) {
      return 'warning';
    }
    if (lower.includes('loss') || lower.includes('cancel') || lower.includes('reject')) {
      return 'danger';
    }
    return 'neutral';
  }
}
