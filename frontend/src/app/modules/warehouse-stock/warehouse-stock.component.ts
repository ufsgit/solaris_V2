import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { SaveWarehouseStockPayload, WarehouseStock } from '../../models/warehouse-stock.model';
import { AlertService } from '../../services/alert.service';
import { WarehouseStockService } from '../../services/warehouse-stock.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { WarehouseStockModalComponent } from './warehouse-stock-modal/warehouse-stock-modal.component';

@Component({
  selector: 'app-warehouse-stock',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    ActionButtonComponent,
    ConfirmModalComponent,
    DataTableComponent,
    DropdownComponent,
    WarehouseStockModalComponent,
  ],
  templateUrl: './warehouse-stock.component.html',
  styleUrl: './warehouse-stock.component.scss',
})
export class WarehouseStockComponent implements OnInit {
  private readonly warehouseStockService = inject(WarehouseStockService);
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

  readonly warehouseStocks = signal<WarehouseStock[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingWarehouseStock = signal<WarehouseStock | null>(null);
  readonly deletingWarehouseStock = signal<WarehouseStock | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'warehouseId', label: 'Warehouse ID' },
    { key: 'itemId', label: 'Item ID' },
    { key: 'qtyOnHand', label: 'Qty On Hand' },
    { key: 'qtyReserved', label: 'Qty Reserved' },
    { key: 'reorderLevel', label: 'Reorder Level' },
    { key: 'statusLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.warehouseStocks().map((ws, idx) => ({
      ...ws,
      rowNo: start + idx + 1,
      statusLabel: ws.isActive ? 'Active' : 'Inactive',
      statusLabelVariant: ws.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    const id = current === 'active' ? 1 : current === 'inactive' ? 2 : 0;
    return this.statusOptions.filter((o) => o.id === id);
  }

  ngOnInit(): void {
    this.loadWarehouseStocks();
  }

  loadWarehouseStocks(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.warehouseStockService
      .getWarehouseStocks({
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.warehouseStocks.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load warehouse stock.'),
      });
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.statusFilter.set(this.statusIdMap[id] ?? 'all');
    this.page.set(1);
    this.loadWarehouseStocks();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadWarehouseStocks();
  }

  openAddModal(): void {
    this.editingWarehouseStock.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: WarehouseStock): void {
    this.editingWarehouseStock.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingWarehouseStock.set(null);
  }

  saveWarehouseStock(payload: SaveWarehouseStockPayload): void {
    const editing = this.editingWarehouseStock();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.warehouseStockService.updateWarehouseStock(editing.id, payload)
      : this.warehouseStockService.createWarehouseStock(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingWarehouseStock.set(null);
        void this.alertService.success(
          editing ? 'Warehouse stock updated.' : 'Warehouse stock created.'
        );
        this.loadWarehouseStocks();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save warehouse stock.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: WarehouseStock): void {
    this.deletingWarehouseStock.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingWarehouseStock.set(null);
  }

  executeDelete(): void {
    const target = this.deletingWarehouseStock();
    if (!target) return;
    this.saving.set(true);

    this.warehouseStockService
      .deleteWarehouseStock(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingWarehouseStock.set(null);
          void this.alertService.success('Warehouse stock deleted.');
          this.loadWarehouseStocks();
        },
        error: () => {
          this.deletingWarehouseStock.set(null);
          this.errorMessage.set('Failed to delete warehouse stock.');
        },
      });
  }
}
