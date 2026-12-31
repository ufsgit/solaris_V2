import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { SaveVehicleLogPayload, VehicleLog } from '../../models/vehicle-log.model';
import { AlertService } from '../../services/alert.service';
import { VehicleLogService } from '../../services/vehicle-log.service';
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
import { VehicleLogModalComponent } from './vehicle-log-modal/vehicle-log-modal.component';

@Component({
  selector: 'app-vehicle-logs',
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
    VehicleLogModalComponent,
  ],
  templateUrl: './vehicle-logs.component.html',
  styleUrl: './vehicle-logs.component.scss',
})
export class VehicleLogsComponent implements OnInit {
  private readonly vehicleLogService = inject(VehicleLogService);
  private readonly alertService = inject(AlertService);

  readonly logTypeOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Types' },
    { id: 1, label: 'maintenance' },
    { id: 2, label: 'fuel' },
    { id: 3, label: 'trip' },
  ];

  readonly logs = signal<VehicleLog[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly logTypeFilter = signal('ALL');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingLog = signal<VehicleLog | null>(null);
  readonly deletingLog = signal<VehicleLog | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'vehicleDisplay', label: 'Vehicle' },
    { key: 'logType', label: 'Log Type', type: 'badge' },
    { key: 'serviceRequestDisplay', label: 'Service Request' },
    { key: 'costDisplay', label: 'Cost' },
    { key: 'logDateDisplay', label: 'Log Date' },
    { key: 'notesDisplay', label: 'Notes' },
    { key: 'activeLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.logs().map((l, idx) => ({
      ...l,
      rowNo: start + idx + 1,
      vehicleDisplay: l.vehicleRegNumber
        ? l.vehicleModel
          ? `${l.vehicleRegNumber} (${l.vehicleModel})`
          : l.vehicleRegNumber
        : `Vehicle #${l.vehicleId}`,
      logTypeVariant: this.getLogTypeVariant(l.logType),
      serviceRequestDisplay:
        l.serviceRequestTicketNo || (l.serviceRequestId ? `SR #${l.serviceRequestId}` : '—'),
      costDisplay: Number(l.cost ?? 0).toFixed(2),
      logDateDisplay: l.logDateDisplay || '—',
      notesDisplay:
        l.notes && l.notes.length > 50 ? l.notes.slice(0, 50) + '…' : l.notes || '—',
      activeLabel: l.isActive ? 'Active' : 'Inactive',
      activeLabelVariant: l.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedLogTypeItems(): SingleDropdownOption[] {
    const current = this.logTypeFilter();
    if (current === 'ALL') return [this.logTypeOptions[0]];
    return this.logTypeOptions.filter((o) => o.label === current);
  }

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.vehicleLogService
      .getVehicleLogs({
        search: this.search(),
        logType: this.logTypeFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          const list = res?.data || [];
          this.logs.set(list);
          this.total.set(res?.pagination?.total ?? list.length);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.message || 'Failed to load vehicle logs.');
        },
      });
  }

  onSearchChange(term: string): void {
    this.search.set(term);
    this.page.set(1);
    this.loadLogs();
  }

  onLogTypeDropdownChange(items: SingleDropdownOption[]): void {
    const selected = items?.[0];
    this.logTypeFilter.set(
      !selected || Number(selected.id) === 0 ? 'ALL' : selected.label
    );
    this.page.set(1);
    this.loadLogs();
  }

  goToPage(nextPage: number): void {
    this.page.set(nextPage);
    this.loadLogs();
  }

  openAddModal(): void {
    this.editingLog.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: Record<string, unknown>): void {
    const item = this.logs().find((l) => l.id === Number(row['id'])) || null;
    this.editingLog.set(item);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingLog.set(null);
  }

  saveLog(payload: SaveVehicleLogPayload): void {
    if (this.saving()) return;
    this.saving.set(true);
    const current = this.editingLog();
    const req$ = current
      ? this.vehicleLogService.updateVehicleLog(current.id, payload)
      : this.vehicleLogService.createVehicleLog(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.closeModal();
        this.alertService.success(
          current ? 'Vehicle log updated successfully.' : 'Vehicle log created successfully.'
        );
        this.loadLogs();
      },
      error: (err) => {
        this.alertService.error(err?.error?.message || 'Failed to save vehicle log.');
      },
    });
  }

  confirmDelete(row: Record<string, unknown>): void {
    const item = this.logs().find((l) => l.id === Number(row['id'])) || null;
    this.deletingLog.set(item);
  }

  cancelDelete(): void {
    this.deletingLog.set(null);
  }

  executeDelete(): void {
    const target = this.deletingLog();
    if (!target) return;
    this.saving.set(true);
    this.vehicleLogService
      .deleteVehicleLog(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingLog.set(null);
          this.alertService.success('Vehicle log deleted successfully.');
          this.loadLogs();
        },
        error: (err) => {
          this.alertService.error(err?.error?.message || 'Failed to delete vehicle log.');
        },
      });
  }

  private getLogTypeVariant(logType: string): string {
    switch (logType) {
      case 'maintenance':
        return 'warning';
      case 'fuel':
        return 'info';
      case 'trip':
        return 'success';
      default:
        return 'neutral';
    }
  }
}
