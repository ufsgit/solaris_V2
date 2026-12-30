import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  SaveUserWarehousePermissionPayload,
  UserWarehousePermission,
} from '../../models/user-warehouse-permission.model';
import { AlertService } from '../../services/alert.service';
import { UserWarehousePermissionService } from '../../services/user-warehouse-permission.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { UserWarehousePermissionModalComponent } from './user-warehouse-permission-modal/user-warehouse-permission-modal.component';

@Component({
  selector: 'app-user-warehouse-permissions',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    ActionButtonComponent,
    ConfirmModalComponent,
    DataTableComponent,
    DropdownComponent,
    UserWarehousePermissionModalComponent,
  ],
  templateUrl: './user-warehouse-permissions.component.html',
  styleUrl: './user-warehouse-permissions.component.scss',
})
export class UserWarehousePermissionsComponent implements OnInit {
  private readonly permissionsService = inject(UserWarehousePermissionService);
  private readonly alertService = inject(AlertService);

  readonly statusOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Status' },
    { id: 1, label: 'Active' },
    { id: 2, label: 'Inactive' },
  ];

  private readonly statusIdMap: Record<number, 'all' | 'active' | 'inactive'> = {
    0: 'all',
    1: 'active',
    2: 'inactive',
  };

  readonly permissions = signal<UserWarehousePermission[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingPermission = signal<UserWarehousePermission | null>(null);
  readonly deletingPermission = signal<UserWarehousePermission | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'userId', label: 'User ID' },
    { key: 'warehouseId', label: 'Warehouse ID' },
    { key: 'viewLabel', label: 'View', type: 'badge' },
    { key: 'editLabel', label: 'Edit', type: 'badge' },
    { key: 'approveLabel', label: 'Approve', type: 'badge' },
    { key: 'statusLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.permissions().map((p, idx) => ({
      ...p,
      rowNo: start + idx + 1,
      viewLabel: p.canView ? 'Yes' : 'No',
      viewLabelVariant: p.canView ? 'success' : 'neutral',
      editLabel: p.canEdit ? 'Yes' : 'No',
      editLabelVariant: p.canEdit ? 'info' : 'neutral',
      approveLabel: p.canApprove ? 'Yes' : 'No',
      approveLabelVariant: p.canApprove ? 'warning' : 'neutral',
      statusLabel: p.isActive ? 'Active' : 'Inactive',
      statusLabelVariant: p.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    const id = current === 'active' ? 1 : current === 'inactive' ? 2 : 0;
    return this.statusOptions.filter((o) => o.id === id);
  }

  ngOnInit(): void {
    this.loadPermissions();
  }

  loadPermissions(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.permissionsService
      .getPermissions({
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.permissions.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load user warehouse permissions.'),
      });
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.statusFilter.set(this.statusIdMap[id] ?? 'all');
    this.page.set(1);
    this.loadPermissions();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadPermissions();
  }

  openAddModal(): void {
    this.editingPermission.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: UserWarehousePermission): void {
    this.editingPermission.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingPermission.set(null);
  }

  savePermission(payload: SaveUserWarehousePermissionPayload): void {
    const editing = this.editingPermission();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.permissionsService.updatePermission(editing.id, payload)
      : this.permissionsService.createPermission(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingPermission.set(null);
        void this.alertService.success(
          editing ? 'Permission updated.' : 'Permission created.'
        );
        this.loadPermissions();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save permission.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: UserWarehousePermission): void {
    this.deletingPermission.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingPermission.set(null);
  }

  executeDelete(): void {
    const target = this.deletingPermission();
    if (!target) return;
    this.saving.set(true);

    this.permissionsService
      .deletePermission(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingPermission.set(null);
          void this.alertService.success('Permission deleted.');
          this.loadPermissions();
        },
        error: () => {
          this.deletingPermission.set(null);
          this.errorMessage.set('Failed to delete permission.');
        },
      });
  }
}
