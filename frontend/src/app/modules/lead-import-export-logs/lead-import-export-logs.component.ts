import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  LeadImportExportLog,
  SaveLeadImportExportLogPayload,
} from '../../models/lead-import-export-log.model';
import { AlertService } from '../../services/alert.service';
import { LeadImportExportLogService } from '../../services/lead-import-export-log.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { LeadImportExportLogModalComponent } from './lead-import-export-log-modal/lead-import-export-log-modal.component';

@Component({
  selector: 'app-lead-import-export-logs',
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
    LeadImportExportLogModalComponent,
  ],
  templateUrl: './lead-import-export-logs.component.html',
  styleUrl: './lead-import-export-logs.component.scss',
})
export class LeadImportExportLogsComponent implements OnInit {
  private readonly logsService = inject(LeadImportExportLogService);
  private readonly alertService = inject(AlertService);

  readonly typeOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Types' },
    { id: 1, label: 'import' },
    { id: 2, label: 'export' },
  ];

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

  readonly logs = signal<LeadImportExportLog[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly typeFilter = signal<'' | 'import' | 'export'>('');
  readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingLog = signal<LeadImportExportLog | null>(null);
  readonly deletingLog = signal<LeadImportExportLog | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'companyId', label: 'Company ID' },
    { key: 'type', label: 'Type', type: 'badge' },
    { key: 'fileUrlDisplay', label: 'File URL' },
    { key: 'totalRows', label: 'Total Rows' },
    { key: 'duplicateCount', label: 'Duplicates' },
    { key: 'statusDisplay', label: 'Status' },
    { key: 'createdBy', label: 'Created By' },
    { key: 'createdDate', label: 'Created Date' },
    { key: 'activeLabel', label: 'Active', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.logs().map((log, idx) => ({
      ...log,
      rowNo: start + idx + 1,
      fileUrlDisplay: log.fileUrl || '—',
      statusDisplay: log.status || '—',
      typeVariant: log.type === 'import' ? 'info' : 'warning',
      activeLabel: log.isActive ? 'Active' : 'Inactive',
      activeLabelVariant: log.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedTypeItems(): SingleDropdownOption[] {
    const current = this.typeFilter();
    if (!current) return [this.typeOptions[0]];
    return this.typeOptions.filter((t) => t.label === current);
  }

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    const id = current === 'active' ? 1 : current === 'inactive' ? 2 : 0;
    return this.statusOptions.filter((o) => o.id === id);
  }

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.logsService
      .getLogs({
        search: this.search(),
        type: this.typeFilter(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.logs.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load lead import/export logs.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadLogs();
  }

  onTypeDropdownChange(items: SingleDropdownOption[]): void {
    const selected = items[0];
    this.typeFilter.set(
      !selected || selected.id === 0 ? '' : (selected.label as 'import' | 'export')
    );
    this.page.set(1);
    this.loadLogs();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.statusFilter.set(this.statusIdMap[id] ?? 'all');
    this.page.set(1);
    this.loadLogs();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadLogs();
  }

  openAddModal(): void {
    this.editingLog.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: LeadImportExportLog): void {
    this.editingLog.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingLog.set(null);
  }

  saveLog(payload: SaveLeadImportExportLogPayload): void {
    const editing = this.editingLog();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.logsService.updateLog(editing.id, payload)
      : this.logsService.createLog(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingLog.set(null);
        void this.alertService.success(editing ? 'Log updated.' : 'Log created.');
        this.loadLogs();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save log.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: LeadImportExportLog): void {
    this.deletingLog.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingLog.set(null);
  }

  executeDelete(): void {
    const target = this.deletingLog();
    if (!target) return;
    this.saving.set(true);

    this.logsService
      .deleteLog(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingLog.set(null);
          void this.alertService.success('Log deleted.');
          this.loadLogs();
        },
        error: () => {
          this.deletingLog.set(null);
          this.errorMessage.set('Failed to delete log.');
        },
      });
  }
}
