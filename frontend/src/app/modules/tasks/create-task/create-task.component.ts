import { CommonModule, DOCUMENT } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { finalize } from 'rxjs';
import { AlertService } from '../../../services/alert.service';
import { DatePickerComponent } from '../../../shared/components/date-picker/date-picker.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';
import { SaveTaskPayload, TaskRow, TasksStateService } from '../tasks-state.service';

export interface CreateTaskFormValue {
  taskName: string;
  taskStatusId: number | null;
  taskStatusName: string;
  description: string;
  taskStartDate: string;
  toUserId: number | null;
  toUserName: string;
}

@Component({
  selector: 'app-create-task',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DropdownComponent,
    DatePickerComponent,
  ],
  templateUrl: './create-task.component.html',
  styleUrl: './create-task.component.scss',
})
export class CreateTaskComponent implements OnInit, OnChanges, OnDestroy {
  private readonly alertService = inject(AlertService);
  private readonly document = inject(DOCUMENT);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly tasksState = inject(TasksStateService);

  private previousBodyOverflow: string | null = null;
  private isRouteMode = false;
  private returnUrl = '/tasks';

  @Input() isOpen = false;
  @Input() task: TaskRow | null = null;
  @Input() leadId: number | null = null;
  @Input() leadName: string | null = null;
  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly created = new EventEmitter<CreateTaskFormValue>();

  taskName = '';
  private readonly api = inject(ApiService);
  selectedTaskTypeItems: SingleDropdownOption[] = [];
  selectedTaskTypeDepartmentId: number | null = null;
  selectedTaskStatusItems: SingleDropdownOption[] = [];
  selectedAssignedToItems: SingleDropdownOption[] = [];
  description = '';
  taskStartDate = this.getTodayIso();

  readonly submitting = signal(false);

  get isEditMode(): boolean {
    return Boolean(this.task);
  }

  ngOnInit(): void {
    const routePath = this.route.routeConfig?.path;
    const parentPath = this.route.parent?.routeConfig?.path;
    if (routePath === 'add-task' || routePath === 'add-tasks' || parentPath === 'add-tasks') {
      this.isRouteMode = true;
      this.isOpen = true;
      const stateReturn = (history.state as { returnUrl?: string } | null)?.returnUrl;
      if (
        stateReturn &&
        !stateReturn.startsWith('/tasks/add-task') &&
        !stateReturn.startsWith('/add-tasks')
      ) {
        this.returnUrl = stateReturn;
      }
      this.resetForm();
      this.lockBodyScroll();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.isRouteMode) return;
    if (changes['isOpen'] || changes['task']) {
      if (this.isOpen) {
        this.lockBodyScroll();
        if (this.task) {
          this.taskName = this.task.taskName || '';
          this.selectedTaskTypeItems =
            this.task.taskTypeId || this.task.taskTypeName || this.task.taskName
              ? [
                  {
                    id: this.task.taskTypeId ?? 0,
                    label: this.task.taskTypeName || this.task.taskName,
                  },
                ]
              : [];
          this.selectedTaskStatusItems = this.task.taskStatusName
            ? [{ id: this.task.taskStatusId || 0, label: this.task.taskStatusName }]
            : [];
          this.selectedAssignedToItems = this.task.toUserName
            ? [{ id: this.task.toUserId || 0, label: this.task.toUserName }]
            : [];
          this.description = this.task.description || '';
          this.taskStartDate = this.task.taskStartDate || this.getTodayIso();
        } else {
          this.resetForm();
        }
      } else {
        this.unlockBodyScroll();
      }
    }
  }

  ngOnDestroy(): void {
    this.unlockBodyScroll();
  }

  private resetForm(): void {
    this.taskName = '';
    this.selectedTaskTypeItems = [];
    this.selectedTaskTypeDepartmentId = null;
    this.selectedTaskStatusItems = [];
    this.selectedAssignedToItems = [];
    this.description = '';
    this.taskStartDate = this.getTodayIso();
  }

  private lockBodyScroll(): void {
    const body = this.document?.body;
    if (!body) return;
    if (this.previousBodyOverflow === null) {
      this.previousBodyOverflow = body.style.overflow;
    }
    body.style.overflow = 'hidden';
  }

  private unlockBodyScroll(): void {
    const body = this.document?.body;
    if (!body || this.previousBodyOverflow === null) return;
    body.style.overflow = this.previousBodyOverflow;
    this.previousBodyOverflow = null;
  }

  onTaskTypeChange(items: SingleDropdownOption[]): void {
    this.selectedTaskTypeItems = items;
    this.taskName = items[0]?.label ?? '';
    this.selectedAssignedToItems = [];
    this.selectedTaskTypeDepartmentId = null;
    const taskTypeId = items[0]?.id;
    if (taskTypeId) {
      this.api
        .get<{ data?: { departmentId?: number | null; department_id?: number | null } }>(
          `/web/task-type/${taskTypeId}`
        )
        .subscribe({
          next: (res) => {
            this.selectedTaskTypeDepartmentId =
              res?.data?.departmentId ?? res?.data?.department_id ?? null;
          },
        });
    }
  }

  onTaskStatusChange(items: SingleDropdownOption[]): void {
    this.selectedTaskStatusItems = items;
  }

  onAssignedToChange(items: SingleDropdownOption[]): void {
    this.selectedAssignedToItems = items;
  }

  onCancel(): void {
    if (this.submitting()) return;
    if (this.isRouteMode) {
      this.unlockBodyScroll();
      void this.router.navigateByUrl(this.returnUrl);
      return;
    }
    this.closed.emit();
  }

  onSubmit(): void {
    const trimmedName = this.taskName.trim();
    if (!trimmedName) {
      void this.alertService.warning('Please enter a Task Name.');
      return;
    }

    const statusOpt = this.selectedTaskStatusItems[0] ?? null;
    const userOpt = this.selectedAssignedToItems[0] ?? null;

    const payload: SaveTaskPayload = {
      taskName: trimmedName,
      taskStatusId: statusOpt?.id || null,
      taskStatusName: statusOpt?.label || '',
      description: this.description.trim(),
      taskStartDate: this.taskStartDate,
      toUserId: userOpt?.id || null,
      toUserName: userOpt?.label || '',
    };

    if (this.isRouteMode) {
      this.submitting.set(true);
      this.tasksState
        .createTask(payload)
        .pipe(finalize(() => this.submitting.set(false)))
        .subscribe({
          next: (created) => {
            this.unlockBodyScroll();
            void this.alertService.success(`Task "${created.taskName}" created.`);
            void this.router.navigateByUrl(this.returnUrl);
          },
        });
      return;
    }

    this.created.emit({
      ...payload,
      ...(this.selectedTaskTypeItems[0]?.id !== undefined
        ? { taskTypeId: this.selectedTaskTypeItems[0].id }
        : {}),
      ...(this.leadId !== null ? { leadId: this.leadId } : {}),
      ...(this.leadName ? { leadName: this.leadName } : {}),
    } as CreateTaskFormValue);
  }

  private getTodayIso(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
