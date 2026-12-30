import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { SaveWarehousePayload, Warehouse } from '../../models/warehouse.model';
import { AlertService } from '../../services/alert.service';
import { WarehouseService } from '../../services/warehouse.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { WarehouseModalComponent } from './warehouse-modal/warehouse-modal.component';

@Component({
  selector: 'app-warehouses',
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
    WarehouseModalComponent,
  ],
  templateUrl: './warehouses.component.html',
  styleUrl: './warehouses.component.scss',
})
export class WarehousesComponent implements OnInit {
  private readonly warehouseService = inject(WarehouseService);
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

  readonly warehouses = signal<Warehouse[]>([]);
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
  readonly editingWarehouse = signal<Warehouse | null>(null);
  readonly deletingWarehouse = signal<Warehouse | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'name', label: 'Warehouse Name' },
    { key: 'code', label: 'Code' },
    { key: 'companyName', label: 'Company Name' },
    { key: 'addressDisplay', label: 'Address' },
    { key: 'statusLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.warehouses().map((wh, idx) => ({
      ...wh,
      rowNo: start + idx + 1,
      addressDisplay: wh.address || '—',
      statusLabel: wh.isActive ? 'Active' : 'Inactive',
      statusLabelVariant: wh.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    const id = current === 'active' ? 1 : current === 'inactive' ? 2 : 0;
    return this.statusOptions.filter((o) => o.id === id);
  }

  ngOnInit(): void {
    this.loadWarehouses();
  }

  loadWarehouses(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.warehouseService
      .getWarehouses({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.warehouses.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load warehouses.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadWarehouses();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.statusFilter.set(this.statusIdMap[id] ?? 'all');
    this.page.set(1);
    this.loadWarehouses();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadWarehouses();
  }

  openAddModal(): void {
    this.editingWarehouse.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: Warehouse): void {
    this.editingWarehouse.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingWarehouse.set(null);
  }

  saveWarehouse(payload: SaveWarehousePayload): void {
    const editing = this.editingWarehouse();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.warehouseService.updateWarehouse(editing.id, payload)
      : this.warehouseService.createWarehouse(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingWarehouse.set(null);
        void this.alertService.success(
          editing ? 'Warehouse updated.' : 'Warehouse created.'
        );
        this.loadWarehouses();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save warehouse.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: Warehouse): void {
    this.deletingWarehouse.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingWarehouse.set(null);
  }

  executeDelete(): void {
    const target = this.deletingWarehouse();
    if (!target) return;
    this.saving.set(true);

    this.warehouseService
      .deleteWarehouse(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingWarehouse.set(null);
          void this.alertService.success('Warehouse deleted.');
          this.loadWarehouses();
        },
        error: () => {
          this.deletingWarehouse.set(null);
          this.errorMessage.set('Failed to delete warehouse.');
        },
      });
  }
}
