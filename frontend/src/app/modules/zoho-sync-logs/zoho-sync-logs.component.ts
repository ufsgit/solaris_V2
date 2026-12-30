import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  SaveZohoSyncLogPayload,
  ZohoSyncLog,
} from '../../models/zoho-sync-log.model';
import { AlertService } from '../../services/alert.service';
import { ZohoSyncLogService } from '../../services/zoho-sync-log.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import {
  DataTableComponent,
  TableColumn,
} from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { ZohoSyncLogModalComponent } from './zoho-sync-log-modal/zoho-sync-log-modal.component';

@Component({
  selector: 'app-zoho-sync-logs',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    DataTableComponent,
    DebouncedSearchComponent,
    DropdownComponent,
    ActionButtonComponent,
    ConfirmModalComponent,
    ZohoSyncLogModalComponent,
  ],
  templateUrl: './zoho-sync-logs.component.html',
  styleUrl: './zoho-sync-logs.component.scss',
})
export class ZohoSyncLogsComponent implements OnInit {
  private readonly syncLogService = inject(ZohoSyncLogService);
  private readonly alertService = inject(AlertService);

  readonly statusOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Status' },
    { id: 1, label: 'PENDING' },
    { id: 2, label: 'IN_PROGRESS' },
    { id: 3, label: 'SYNCED' },
    { id: 4, label: 'FAILED' },
  ];

  readonly syncLogs = signal<ZohoSyncLog[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly statusFilter = signal('ALL');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingSyncLog = signal<ZohoSyncLog | null>(null);
  readonly deletingSyncLog = signal<ZohoSyncLog | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'companyDisplay', label: 'Company' },
    { key: 'entityType', label: 'Entity Type' },
    { key: 'localId', label: 'Local ID' },
    { key: 'zohoIdDisplay', label: 'Zoho ID' },
    { key: 'syncStatus', label: 'Sync Status', type: 'badge' },
    { key: 'lastSyncedAtDisplay', label: 'Last Synced' },
    { key: 'errorDisplay', label: 'Error' },
    { key: 'activeLabel', label: 'Active', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.syncLogs().map((log, idx) => ({
      ...log,
      rowNo: start + idx + 1,
      companyDisplay: log.companyName || `Company #${log.companyId}`,
      zohoIdDisplay: log.zohoId || '—',
      syncStatusVariant: this.getSyncStatusVariant(log.syncStatus),
      lastSyncedAtDisplay: log.lastSyncedAtDisplay || '—',
      errorDisplay:
        log.errorMessage && log.errorMessage.length > 45
          ? log.errorMessage.slice(0, 45) + '…'
          : log.errorMessage || '—',
      activeLabel: log.isActive ? 'Active' : 'Inactive',
      activeLabelVariant: log.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    if (current === 'ALL') return [this.statusOptions[0]];
    return this.statusOptions.filter((o) => o.label === current);
  }

  ngOnInit(): void {
    this.loadSyncLogs();
  }

  loadSyncLogs(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    const statusParam = this.statusFilter() === 'ALL' ? '' : this.statusFilter();
    this.syncLogService
      .getZohoSyncLogs({
        search: this.search(),
        syncStatus: statusParam,
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          const list = res?.data || [];
          this.syncLogs.set(list);
          this.total.set(res?.pagination?.total ?? list.length);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.message || 'Failed to load Zoho sync logs.');
        },
      });
  }

  onSearchChange(term: string): void {
    this.search.set(term);
    this.page.set(1);
    this.loadSyncLogs();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const selected = items?.[0];
    this.statusFilter.set(!selected || Number(selected.id) === 0 ? 'ALL' : selected.label);
    this.page.set(1);
    this.loadSyncLogs();
  }

  goToPage(nextPage: number): void {
    this.page.set(nextPage);
    this.loadSyncLogs();
  }

  openAddModal(): void {
    this.editingSyncLog.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: Record<string, unknown>): void {
    const item = this.syncLogs().find((l) => l.id === Number(row['id'])) || null;
    this.editingSyncLog.set(item);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingSyncLog.set(null);
  }

  saveSyncLog(payload: SaveZohoSyncLogPayload): void {
    this.saving.set(true);
    const current = this.editingSyncLog();
    const req$ = current
      ? this.syncLogService.updateZohoSyncLog(current.id, payload)
      : this.syncLogService.createZohoSyncLog(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.closeModal();
        this.alertService.success(
          current
            ? 'Zoho sync log updated successfully.'
            : 'Zoho sync log created successfully.'
        );
        this.loadSyncLogs();
      },
      error: (err) => {
        this.alertService.error(err?.error?.message || 'Failed to save Zoho sync log.');
      },
    });
  }

  confirmDelete(row: Record<string, unknown>): void {
    const item = this.syncLogs().find((l) => l.id === Number(row['id'])) || null;
    this.deletingSyncLog.set(item);
  }

  cancelDelete(): void {
    this.deletingSyncLog.set(null);
  }

  executeDelete(): void {
    const target = this.deletingSyncLog();
    if (!target) return;
    this.saving.set(true);
    this.syncLogService
      .deleteZohoSyncLog(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingSyncLog.set(null);
          this.alertService.success('Zoho sync log deleted successfully.');
          this.loadSyncLogs();
        },
        error: (err) => {
          this.alertService.error(err?.error?.message || 'Failed to delete Zoho sync log.');
        },
      });
  }

  private getSyncStatusVariant(status: string): string {
    switch (status) {
      case 'PENDING':
        return 'info';
      case 'IN_PROGRESS':
        return 'warning';
      case 'SYNCED':
        return 'success';
      case 'FAILED':
        return 'danger';
      default:
        return 'neutral';
    }
  }
}
