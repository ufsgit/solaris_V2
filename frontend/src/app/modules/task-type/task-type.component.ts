import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { AlertService } from '../../services/alert.service';
import { TaskTypeRecord, TaskTypeService } from '../../services/task-type.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import {
  DataTableComponent,
  TableColumn,
} from '../../shared/components/data-table/data-table.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';

export interface TaskTypeItem {
  id: number;
  name: string;
  duration: string;
  orderBy: number | null;
  departmentId: number | null;
  departmentName: string;
  statusId: number | null;
  statusName: string;
  enquiryForId: number;
  enquiryForName: string;
  dailyTarget: number | null;
  monthlyTarget: number | null;
  managedStatusIds: number[];
}

export interface ManageStatusOption {
  id: number;
  name: string;
}

@Component({
  selector: 'app-task-type',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    DataTableComponent,
    ActionButtonComponent,
    DropdownComponent,
  ],
  templateUrl: './task-type.component.html',
  styleUrl: './task-type.component.scss',
})
export class TaskTypeComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly alertService = inject(AlertService);
  private readonly taskTypeService = inject(TaskTypeService);

  readonly loading = signal(false);
  readonly totalRecords = signal(0);
  readonly totalPages = signal(1);

  readonly columns: TableColumn[] = [
    { key: 'name', label: 'Task Type', type: 'badge' },
    { key: 'departmentName', label: 'Department' },
  ];

  readonly enquiryForOptions: SingleDropdownOption[] = [];
  readonly departmentOptions: SingleDropdownOption[] = [];
  readonly statusOptions: SingleDropdownOption[] = [];
  readonly manageStatusList: ManageStatusOption[] = [];

  readonly taskTypes = signal<TaskTypeRecord[]>([]);

  readonly searchQuery = signal('');
  readonly selectedEnquiryForId = signal<number>(0);
  readonly currentPage = signal(1);
  readonly pageSize = signal(15);

  readonly selectedEnquiryForItems = signal<SingleDropdownOption[]>([]);

  readonly filteredItems = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    return this.taskTypes()
      .filter((item) => {
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          (item.departmentName ?? '').toLowerCase().includes(q)
        );
      })
      .map((item) => ({
        ...item,
        nameVariant: 'neutral',
      }));
  });

  readonly totalCount = computed(() => this.totalRecords());
  readonly pagedItems = computed(() => this.filteredItems());

  ngOnInit(): void {
    this.loadTaskTypes();
  }

  loadTaskTypes(): void {
    this.loading.set(true);
    this.taskTypeService
      .listTaskTypes({
        search: this.searchQuery().trim(),
        page: this.currentPage(),
        limit: this.pageSize(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.taskTypes.set(res?.data ?? []);
          this.totalRecords.set(res?.pagination?.total ?? (res?.data?.length ?? 0));
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => {
          this.alertService.error('Failed to load task types.');
        },
      });
  }

  // Modal state
  readonly isModalOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly formSubmitted = signal(false);
  readonly itemPendingDelete = signal<TaskTypeRecord | null>(null);

  // Form fields
  taskTypeName = '';
  duration = '';
  orderBy: number | null = null;
  selectedDepartment = signal<SingleDropdownOption[]>([]);
  selectedStatus = signal<SingleDropdownOption[]>([]);
  dailyTarget: number | null = null;
  monthlyTarget: number | null = null;
  selectedManageStatusIds = signal<number[]>([]);

  readonly allManageStatusesSelected = computed(
    () =>
      this.manageStatusList.length > 0 &&
      this.selectedManageStatusIds().length === this.manageStatusList.length
  );

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1);
    this.loadTaskTypes();
  }

  onEnquiryForFilterChange(selected: SingleDropdownOption[]): void {
    this.selectedEnquiryForItems.set(selected);
    this.selectedEnquiryForId.set(selected[0]?.id ?? 0);
    this.currentPage.set(1);
  }

  onPageChange(page: number): void {
    this.currentPage.set(page);
    this.loadTaskTypes();
  }

  openAddModal(): void {
    this.router.navigate(['/task-type/add']);
  }

  openEditModal(item: TaskTypeRecord): void {
    this.router.navigate(['/task-type/edit', item.id]);
  }

  confirmDelete(item: TaskTypeRecord): void {
    this.itemPendingDelete.set(item);
  }

  cancelDelete(): void {
    this.itemPendingDelete.set(null);
  }

  deleteConfirmed(): void {
    const target = this.itemPendingDelete();
    if (!target) return;
    this.taskTypeService.deleteTaskType(target.id).subscribe({
      next: () => {
        this.itemPendingDelete.set(null);
        this.alertService.success(`Deleted "${target.name}".`);
        this.loadTaskTypes();
      },
      error: () => {
        this.alertService.error('Failed to delete task type.');
      },
    });
  }
}
