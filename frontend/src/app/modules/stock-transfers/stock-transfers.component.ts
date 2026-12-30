import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  SaveStockTransferPayload,
  StockTransfer,
} from '../../models/stock-transfer.model';
import { AlertService } from '../../services/alert.service';
import { StockTransferService } from '../../services/stock-transfer.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { StockTransferModalComponent } from './stock-transfer-modal/stock-transfer-modal.component';

@Component({
  selector: 'app-stock-transfers',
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
    StockTransferModalComponent,
  ],
  templateUrl: './stock-transfers.component.html',
  styleUrl: './stock-transfers.component.scss',
})
export class StockTransfersComponent implements OnInit {
  private readonly stockTransferService = inject(StockTransferService);
  private readonly alertService = inject(AlertService);

  readonly statusOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Status' },
    { id: 1, label: 'requested' },
    { id: 2, label: 'dispatched' },
    { id: 3, label: 'received' },
  ];

  readonly stockTransfers = signal<StockTransfer[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly statusFilter = signal('all');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingStockTransfer = signal<StockTransfer | null>(null);
  readonly deletingStockTransfer = signal<StockTransfer | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'transferNo', label: 'Transfer No' },
    { key: 'fromWarehouseId', label: 'From Warehouse' },
    { key: 'toWarehouseId', label: 'To Warehouse' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'dispatchedAtDisplay', label: 'Dispatched' },
    { key: 'receivedAtDisplay', label: 'Received' },
    { key: 'activeLabel', label: 'Active', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.stockTransfers().map((st, idx) => ({
      ...st,
      rowNo: start + idx + 1,
      statusVariant: this.getStatusVariant(st.status),
      activeLabel: st.isActive ? 'Active' : 'Inactive',
      activeLabelVariant: st.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    if (current === 'all') return [this.statusOptions[0]];
    return this.statusOptions.filter((o) => o.label === current);
  }

  ngOnInit(): void {
    this.loadStockTransfers();
  }

  loadStockTransfers(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.stockTransferService
      .getStockTransfers({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.stockTransfers.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load stock transfers.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadStockTransfers();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const selected = items[0];
    this.statusFilter.set(!selected || selected.id === 0 ? 'all' : selected.label);
    this.page.set(1);
    this.loadStockTransfers();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadStockTransfers();
  }

  openAddModal(): void {
    this.editingStockTransfer.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: StockTransfer): void {
    this.editingStockTransfer.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingStockTransfer.set(null);
  }

  saveStockTransfer(payload: SaveStockTransferPayload): void {
    const editing = this.editingStockTransfer();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.stockTransferService.updateStockTransfer(editing.id, payload)
      : this.stockTransferService.createStockTransfer(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingStockTransfer.set(null);
        void this.alertService.success(
          editing ? 'Stock transfer updated.' : 'Stock transfer created.'
        );
        this.loadStockTransfers();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save stock transfer.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: StockTransfer): void {
    this.deletingStockTransfer.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingStockTransfer.set(null);
  }

  executeDelete(): void {
    const target = this.deletingStockTransfer();
    if (!target) return;
    this.saving.set(true);

    this.stockTransferService
      .deleteStockTransfer(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingStockTransfer.set(null);
          void this.alertService.success('Stock transfer deleted.');
          this.loadStockTransfers();
        },
        error: () => {
          this.deletingStockTransfer.set(null);
          this.errorMessage.set('Failed to delete stock transfer.');
        },
      });
  }

  private getStatusVariant(status: string): string {
    switch ((status || '').toLowerCase()) {
      case 'received':
        return 'success';
      case 'dispatched':
        return 'warning';
      default:
        return 'neutral';
    }
  }
}
