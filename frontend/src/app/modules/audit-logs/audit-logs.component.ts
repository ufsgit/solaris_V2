import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { AuditLog, SaveAuditLogPayload } from '../../models/audit-log.model';
import { AlertService } from '../../services/alert.service';
import { AuditLogService } from '../../services/audit-log.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { AuditLogModalComponent } from './audit-log-modal/audit-log-modal.component';

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    ActionButtonComponent,
    ConfirmModalComponent,
    DataTableComponent,
    DebouncedSearchComponent,
    DropdownComponent,
    AuditLogModalComponent,
  ],
  templateUrl: './audit-logs.component.html',
  styleUrl: './audit-logs.component.scss',
})
export class AuditLogsComponent implements OnInit {
  private readonly auditLogService = inject(AuditLogService);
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

  readonly auditLogs = signal<AuditLog[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingAuditLog = signal<AuditLog | null>(null);
  readonly deletingAuditLog = signal<AuditLog | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'companyName', label: 'Company Name' },
    { key: 'userDisplay', label: 'User ID' },
    { key: 'entityType', label: 'Entity Type' },
    { key: 'entityId', label: 'Entity ID' },
    { key: 'action', label: 'Action', type: 'badge' },
    { key: 'createdDate', label: 'Created Date' },
    { key: 'statusLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.auditLogs().map((log, idx) => ({
      ...log,
      rowNo: start + idx + 1,
      userDisplay: log.userId ?? '—',
      actionVariant: this.getActionVariant(log.action),
      statusLabel: log.isActive ? 'Active' : 'Inactive',
      statusLabelVariant: log.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    const id = current === 'active' ? 1 : current === 'inactive' ? 2 : 0;
    return this.statusOptions.filter((o) => o.id === id);
  }

  ngOnInit(): void {
    this.loadAuditLogs();
  }

  loadAuditLogs(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.auditLogService
      .getAuditLogs({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.auditLogs.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load audit logs.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadAuditLogs();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.statusFilter.set(this.statusIdMap[id] ?? 'all');
    this.page.set(1);
    this.loadAuditLogs();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadAuditLogs();
  }

  openAddModal(): void {
    this.editingAuditLog.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: AuditLog): void {
    this.editingAuditLog.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingAuditLog.set(null);
  }

  saveAuditLog(payload: SaveAuditLogPayload): void {
    const editing = this.editingAuditLog();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.auditLogService.updateAuditLog(editing.id, payload)
      : this.auditLogService.createAuditLog(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingAuditLog.set(null);
        void this.alertService.success(
          editing ? 'Audit log updated.' : 'Audit log created.'
        );
        this.loadAuditLogs();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save audit log.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: AuditLog): void {
    this.deletingAuditLog.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingAuditLog.set(null);
  }

  executeDelete(): void {
    const target = this.deletingAuditLog();
    if (!target) return;
    this.saving.set(true);

    this.auditLogService
      .deleteAuditLog(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingAuditLog.set(null);
          void this.alertService.success('Audit log deleted.');
          this.loadAuditLogs();
        },
        error: () => {
          this.deletingAuditLog.set(null);
          this.errorMessage.set('Failed to delete audit log.');
        },
      });
  }

  private getActionVariant(action: string): string {
    const upper = (action || '').toUpperCase();
    if (upper.includes('CREATE') || upper.includes('INSERT')) return 'success';
    if (upper.includes('UPDATE') || upper.includes('EDIT')) return 'warning';
    if (upper.includes('DELETE') || upper.includes('REMOVE')) return 'danger';
    return 'info';
  }
}
