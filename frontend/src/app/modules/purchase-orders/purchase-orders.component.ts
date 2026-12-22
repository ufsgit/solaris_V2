import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { PurchaseOrder, SavePurchaseOrderPayload } from '../../models/purchase-order.model';
import { AlertService } from '../../services/alert.service';
import { PurchaseOrderService } from '../../services/purchase-order.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { PurchaseOrderModalComponent } from './purchase-order-modal/purchase-order-modal.component';

@Component({
  selector: 'app-purchase-orders',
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
    PurchaseOrderModalComponent,
  ],
  templateUrl: './purchase-orders.component.html',
  styleUrl: './purchase-orders.component.scss',
})
export class PurchaseOrdersComponent implements OnInit {
  private readonly purchaseOrderService = inject(PurchaseOrderService);
  private readonly alertService = inject(AlertService);

  readonly statusOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Status' },
    { id: 1, label: 'DRAFT' },
    { id: 2, label: 'PENDING' },
    { id: 3, label: 'APPROVED' },
    { id: 4, label: 'ORDERED' },
    { id: 5, label: 'RECEIVED' },
    { id: 6, label: 'CANCELLED' },
  ];

  readonly purchaseOrders = signal<PurchaseOrder[]>([]);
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
  readonly editingPurchaseOrder = signal<PurchaseOrder | null>(null);
  readonly deletingPurchaseOrder = signal<PurchaseOrder | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'poNumber', label: 'PO Number' },
    { key: 'orderDateDisplay', label: 'Order Date' },
    { key: 'companyId', label: 'Company ID' },
    { key: 'warehouseId', label: 'Warehouse ID' },
    { key: 'supplierId', label: 'Supplier ID' },
    { key: 'totalAmount', label: 'Total Amount' },
    { key: 'status', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.purchaseOrders().map((po, idx) => ({
      ...po,
      rowNo: start + idx + 1,
      statusVariant: this.getStatusVariant(po.status),
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    if (current === 'ALL') return [this.statusOptions[0]];
    return this.statusOptions.filter((o) => o.label === current);
  }

  ngOnInit(): void {
    this.loadPurchaseOrders();
  }

  loadPurchaseOrders(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.purchaseOrderService
      .getPurchaseOrders({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.purchaseOrders.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load purchase orders.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadPurchaseOrders();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const selected = items[0];
    this.statusFilter.set(!selected || selected.id === 0 ? 'ALL' : selected.label);
    this.page.set(1);
    this.loadPurchaseOrders();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadPurchaseOrders();
  }

  openAddModal(): void {
    this.editingPurchaseOrder.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: PurchaseOrder): void {
    this.editingPurchaseOrder.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingPurchaseOrder.set(null);
  }

  savePurchaseOrder(payload: SavePurchaseOrderPayload): void {
    const editing = this.editingPurchaseOrder();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.purchaseOrderService.updatePurchaseOrder(editing.id, payload)
      : this.purchaseOrderService.createPurchaseOrder(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingPurchaseOrder.set(null);
        void this.alertService.success(
          editing ? 'Purchase order updated.' : 'Purchase order created.'
        );
        this.loadPurchaseOrders();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save purchase order.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: PurchaseOrder): void {
    this.deletingPurchaseOrder.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingPurchaseOrder.set(null);
  }

  executeDelete(): void {
    const target = this.deletingPurchaseOrder();
    if (!target) return;
    this.saving.set(true);

    this.purchaseOrderService
      .deletePurchaseOrder(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingPurchaseOrder.set(null);
          void this.alertService.success('Purchase order deleted.');
          this.loadPurchaseOrders();
        },
        error: () => {
          this.deletingPurchaseOrder.set(null);
          this.errorMessage.set('Failed to delete purchase order.');
        },
      });
  }

  private getStatusVariant(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'APPROVED':
      case 'RECEIVED':
        return 'success';
      case 'ORDERED':
      case 'PENDING':
        return 'warning';
      case 'CANCELLED':
        return 'danger';
      default:
        return 'neutral';
    }
  }
}
