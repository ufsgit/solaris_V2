import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  ProductionOrder,
  SaveProductionOrderPayload,
} from '../../models/production-order.model';
import { AlertService } from '../../services/alert.service';
import { ProductionOrderService } from '../../services/production-order.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { ProductionOrderModalComponent } from './production-order-modal/production-order-modal.component';

@Component({
  selector: 'app-production-orders',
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
    ProductionOrderModalComponent,
  ],
  templateUrl: './production-orders.component.html',
  styleUrl: './production-orders.component.scss',
})
export class ProductionOrdersComponent implements OnInit {
  private readonly productionOrderService = inject(ProductionOrderService);
  private readonly alertService = inject(AlertService);

  readonly statusOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Status' },
    { id: 1, label: 'DRAFT' },
    { id: 2, label: 'PLANNED' },
    { id: 3, label: 'IN_PROGRESS' },
    { id: 4, label: 'COMPLETED' },
    { id: 5, label: 'CANCELLED' },
  ];

  readonly productionOrders = signal<ProductionOrder[]>([]);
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
  readonly editingProductionOrder = signal<ProductionOrder | null>(null);
  readonly deletingProductionOrder = signal<ProductionOrder | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'orderNo', label: 'Order No' },
    { key: 'companyDisplay', label: 'Company' },
    { key: 'warehouseDisplay', label: 'Warehouse' },
    { key: 'bomDisplay', label: 'BOM' },
    { key: 'qtyPlanned', label: 'Qty Planned' },
    { key: 'qtyProduced', label: 'Qty Produced' },
    { key: 'productionCost', label: 'Cost' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'activeLabel', label: 'Active', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.productionOrders().map((po, idx) => ({
      ...po,
      rowNo: start + idx + 1,
      companyDisplay: po.companyName || `#${po.companyId}`,
      warehouseDisplay: po.warehouseName || `#${po.warehouseId}`,
      bomDisplay: po.bomName || `#${po.bomId}`,
      statusVariant: this.getStatusVariant(po.status),
      activeLabel: po.isActive ? 'Active' : 'Inactive',
      activeLabelVariant: po.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    if (current === 'ALL') return [this.statusOptions[0]];
    return this.statusOptions.filter((o) => o.label === current);
  }

  ngOnInit(): void {
    this.loadProductionOrders();
  }

  loadProductionOrders(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.productionOrderService
      .getProductionOrders({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.productionOrders.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load production orders.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadProductionOrders();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const selected = items[0];
    this.statusFilter.set(!selected || selected.id === 0 ? 'ALL' : selected.label);
    this.page.set(1);
    this.loadProductionOrders();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadProductionOrders();
  }

  openAddModal(): void {
    this.editingProductionOrder.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: ProductionOrder): void {
    this.editingProductionOrder.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingProductionOrder.set(null);
  }

  saveProductionOrder(payload: SaveProductionOrderPayload): void {
    const editing = this.editingProductionOrder();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.productionOrderService.updateProductionOrder(editing.id, payload)
      : this.productionOrderService.createProductionOrder(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingProductionOrder.set(null);
        void this.alertService.success(
          editing ? 'Production order updated.' : 'Production order created.'
        );
        this.loadProductionOrders();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save production order.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: ProductionOrder): void {
    this.deletingProductionOrder.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingProductionOrder.set(null);
  }

  executeDelete(): void {
    const target = this.deletingProductionOrder();
    if (!target) return;
    this.saving.set(true);

    this.productionOrderService
      .deleteProductionOrder(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingProductionOrder.set(null);
          void this.alertService.success('Production order deleted.');
          this.loadProductionOrders();
        },
        error: () => {
          this.deletingProductionOrder.set(null);
          this.errorMessage.set('Failed to delete production order.');
        },
      });
  }

  private getStatusVariant(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'COMPLETED':
        return 'success';
      case 'IN_PROGRESS':
      case 'PLANNED':
        return 'warning';
      case 'CANCELLED':
        return 'danger';
      default:
        return 'neutral';
    }
  }
}
