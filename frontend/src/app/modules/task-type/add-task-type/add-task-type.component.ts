import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import { AlertService } from '../../../services/alert.service';
import { ApiService } from '../../../services/api.service';
import { TaskTypeService } from '../../../services/task-type.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

export interface ManageStatusOption {
  id: number;
  name: string;
}

@Component({
  selector: 'app-add-task-type',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    ActionButtonComponent,
    DropdownComponent,
  ],
  templateUrl: './add-task-type.component.html',
  styleUrl: './add-task-type.component.scss',
})
export class AddTaskTypeComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly alertService = inject(AlertService);
  private readonly api = inject(ApiService);
  private readonly taskTypeService = inject(TaskTypeService);
  readonly saving = signal(false);

  readonly editingId = signal<number | null>(
    this.route.snapshot.paramMap.get('id')
      ? Number(this.route.snapshot.paramMap.get('id'))
      : null
  );
  readonly formSubmitted = signal(false);

  // Form fields
  taskTypeName = '';
  taskTypeIcon = '';
  uploadingIcon = signal(false);
  iconFileName = signal('');
  color = '#2563eb';
  orderBy: number | null = null;
  selectedStatus = signal<SingleDropdownOption[]>([]);
  selectedCompany = signal<SingleDropdownOption[]>([]);
  selectedBranch = signal<SingleDropdownOption[]>([]);
  selectedDepartment = signal<SingleDropdownOption[]>([]);
  duration: number | null = null;
  description = '';
  locationTracking = false;
  manualCreation = false;
  dailyTarget = 0;
  monthlyTarget = 0;

  readonly manageStatusList = signal<ManageStatusOption[]>([]);
  readonly selectedManageStatusIds = signal<number[]>([]);
  readonly statusLoading = signal(false);
  private statusPage = 1;
  private statusTotalPages = 1;
  private initialSavedStatusMap = new Map<number, string>();

  readonly allManageStatusesSelected = computed(
    () =>
      this.manageStatusList().length > 0 &&
      this.selectedManageStatusIds().length === this.manageStatusList().length
  );

  ngOnInit(): void {
    this.loadManageStatuses(1, false);
    const id = this.editingId();
    if (id !== null) {
      this.taskTypeService.getTaskTypeById(id).subscribe({
        next: (res) => {
          const d = res?.data;
          if (!d) return;
          this.taskTypeName = d.name ?? '';
          this.taskTypeIcon = d.icon ?? '';
          this.iconFileName.set(d.icon ? d.icon.split('/').pop() || '' : '');
          this.color = d.color || '#2563eb';
          this.orderBy = d.orderBy ?? null;
          this.selectedStatus.set(
            d.statusId ? [{ id: d.statusId, label: d.statusName || '' }] : []
          );
          this.selectedCompany.set(
            d.companyId ? [{ id: d.companyId, label: d.companyName || '' }] : []
          );
          this.selectedBranch.set(
            d.branchId ? [{ id: d.branchId, label: d.branchName || '' }] : []
          );
          this.selectedDepartment.set(
            d.departmentId ? [{ id: d.departmentId, label: d.departmentName || '' }] : []
          );
          this.duration = d.duration ?? null;
          this.description = d.description ?? '';
          this.locationTracking = Boolean(d.locationTracking);
          this.manualCreation = Boolean(d.manualCreation);
          this.dailyTarget = d.dailyTarget ?? 0;
          this.monthlyTarget = d.monthlyTarget ?? 0;
          const savedStatuses = Array.isArray(d.statuses) ? d.statuses : [];
          this.initialSavedStatusMap = new Map(savedStatuses.map((s) => [Number(s.id), s.name]));
          this.selectedManageStatusIds.set(
            savedStatuses.length > 0 ? savedStatuses.map((s) => s.id) : (d.managedStatusIds ?? [])
          );
        },
      });
    }
  }

  loadManageStatuses(page = 1, append = false): void {
    if (this.statusLoading()) return;
    this.statusLoading.set(true);
    this.api
      .get<{
        success: boolean;
        data: { id: number; label: string }[];
        pagination?: { page: number; totalPages: number };
      }>(`/web/dropdown?type=task_status&page=${page}&limit=20`)
      .subscribe({
        next: (res) => {
          const items = (res?.data ?? []).map((item) => ({
            id: item.id,
            name: item.label,
          }));
          this.manageStatusList.update((prev) => (append ? [...prev, ...items] : items));
          this.statusPage = res?.pagination?.page ?? page;
          this.statusTotalPages = res?.pagination?.totalPages ?? 1;
          this.statusLoading.set(false);
        },
        error: () => {
          this.statusLoading.set(false);
        },
      });
  }

  onManageStatusScroll(event: Event): void {
    const el = event.target as HTMLElement;
    if (
      !this.statusLoading() &&
      this.statusPage < this.statusTotalPages &&
      el.scrollTop + el.clientHeight >= el.scrollHeight - 24
    ) {
      this.loadManageStatuses(this.statusPage + 1, true);
    }
  }

  toggleAllManageStatuses(): void {
    if (this.allManageStatusesSelected()) {
      this.selectedManageStatusIds.set([]);
    } else {
      this.selectedManageStatusIds.set(this.manageStatusList().map((s) => s.id));
    }
  }

  toggleManageStatus(id: number): void {
    const current = this.selectedManageStatusIds();
    if (current.includes(id)) {
      this.selectedManageStatusIds.set(current.filter((item) => item !== id));
    } else {
      this.selectedManageStatusIds.set([...current, id]);
    }
  }

  isManageStatusSelected(id: number): boolean {
    return this.selectedManageStatusIds().includes(id);
  }

  goBack(): void {
    this.router.navigate(['/task-type']);
  }

  onCompanyChange(selected: SingleDropdownOption[]): void {
    this.selectedCompany.set(selected);
    this.selectedBranch.set([]);
    this.selectedDepartment.set([]);
  }

  onBranchChange(selected: SingleDropdownOption[]): void {
    this.selectedBranch.set(selected);
    this.selectedDepartment.set([]);
  }

  onIconFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.uploadingIcon.set(true);
    const formData = new FormData();
    formData.append('icon', file);

    this.api
      .post<{ success: boolean; data: { filename: string; path: string } }>(
        '/web/task-type/upload-icon',
        formData
      )
      .subscribe({
        next: (res) => {
          this.taskTypeIcon = res?.data?.path ?? '';
          this.iconFileName.set(file.name);
          this.uploadingIcon.set(false);
        },
        error: () => {
          this.uploadingIcon.set(false);
          this.alertService.error('Failed to upload task type icon.');
        },
      });
  }

  blockNonIntegerKey(event: KeyboardEvent): void {
    if (['.', 'e', 'E', '+', '-'].includes(event.key)) {
      event.preventDefault();
    }
  }

  saveTaskType(): void {
    this.formSubmitted.set(true);
    const name = this.taskTypeName.trim();
    const hasDuration =
      this.duration !== null &&
      this.duration !== undefined &&
      Number.isInteger(Number(this.duration));
    const company = this.selectedCompany()[0] ?? null;
    const branch = this.selectedBranch()[0] ?? null;
    const dept = this.selectedDepartment()[0] ?? null;
    const status = this.selectedStatus()[0] ?? null;

    if (!name || !hasDuration || !company || !branch || !dept || !status) {
      return;
    }

    const selectedIds = [...this.selectedManageStatusIds()];
    const loadedNameById = new Map(this.manageStatusList().map((s) => [s.id, s.name]));
    const statuses = selectedIds.map((id) => ({
      id,
      name: loadedNameById.get(id) ?? this.initialSavedStatusMap.get(id) ?? '',
    }));

    const payload = {
      name,
      icon: this.taskTypeIcon || null,
      color: this.color || null,
      orderBy: this.orderBy ?? null,
      statusId: status.id,
      statusName: status.label,
      companyId: this.selectedCompany()[0]?.id ?? null,
      companyName: this.selectedCompany()[0]?.label ?? null,
      branchId: this.selectedBranch()[0]?.id ?? null,
      branchName: this.selectedBranch()[0]?.label ?? null,
      departmentId: dept.id,
      departmentName: dept.label,
      duration: Number(this.duration),
      description: this.description.trim() || null,
      locationTracking: this.locationTracking,
      manualCreation: this.manualCreation,
      dailyTarget: Number(this.dailyTarget ?? 0),
      monthlyTarget: Number(this.monthlyTarget ?? 0),
      statuses,
      managedStatusIds: selectedIds,
    };

    this.saving.set(true);
    const editId = this.editingId();
    const req$ =
      editId !== null
        ? this.taskTypeService.updateTaskType(editId, payload)
        : this.taskTypeService.createTaskType(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.alertService.success(
          editId !== null
            ? 'Task Type updated successfully.'
            : 'Task Type added successfully.'
        );
        this.goBack();
      },
      error: () => {
        this.alertService.error('Failed to save task type.');
      },
    });
  }
}
