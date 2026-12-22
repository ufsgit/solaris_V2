import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  PurchaseInvoice,
  SavePurchaseInvoicePayload,
} from '../../models/purchase-invoice.model';
import { AlertService } from '../../services/alert.service';
import { PurchaseInvoiceService } from '../../services/purchase-invoice.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { PurchaseInvoiceModalComponent } from './purchase-invoice-modal/purchase-invoice-modal.component';

@Component({
  selector: 'app-purchase-invoices',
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
    PurchaseInvoiceModalComponent,
  ],
  templateUrl: './purchase-invoices.component.html',
  styleUrl: './purchase-invoices.component.scss',
})
export class PurchaseInvoicesComponent implements OnInit {
  private readonly purchaseInvoiceService = inject(PurchaseInvoiceService);
  private readonly alertService = inject(AlertService);

  readonly statusOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Status' },
    { id: 1, label: 'pending' },
    { id: 2, label: 'partial' },
    { id: 3, label: 'paid' },
    { id: 4, label: 'overdue' },
    { id: 5, label: 'cancelled' },
  ];

  readonly purchaseInvoices = signal<PurchaseInvoice[]>([]);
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
  readonly editingPurchaseInvoice = signal<PurchaseInvoice | null>(null);
  readonly deletingPurchaseInvoice = signal<PurchaseInvoice | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'invoiceNo', label: 'Invoice No' },
    { key: 'invoiceDateDisplay', label: 'Invoice Date' },
    { key: 'companyId', label: 'Company ID' },
    { key: 'supplierId', label: 'Supplier ID' },
    { key: 'grnDisplay', label: 'GRN ID' },
    { key: 'taxAmount', label: 'Tax Amount' },
    { key: 'totalAmount', label: 'Total Amount' },
    { key: 'paidAmount', label: 'Paid Amount' },
    { key: 'status', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.purchaseInvoices().map((inv, idx) => ({
      ...inv,
      rowNo: start + idx + 1,
      grnDisplay: inv.grnId ?? '—',
      statusVariant: this.getStatusVariant(inv.status),
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    if (current === 'all') return [this.statusOptions[0]];
    return this.statusOptions.filter((o) => o.label === current);
  }

  ngOnInit(): void {
    this.loadPurchaseInvoices();
  }

  loadPurchaseInvoices(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.purchaseInvoiceService
      .getPurchaseInvoices({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.purchaseInvoices.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load purchase invoices.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadPurchaseInvoices();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const selected = items[0];
    this.statusFilter.set(!selected || selected.id === 0 ? 'all' : selected.label);
    this.page.set(1);
    this.loadPurchaseInvoices();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadPurchaseInvoices();
  }

  openAddModal(): void {
    this.editingPurchaseInvoice.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: PurchaseInvoice): void {
    this.editingPurchaseInvoice.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingPurchaseInvoice.set(null);
  }

  savePurchaseInvoice(payload: SavePurchaseInvoicePayload): void {
    const editing = this.editingPurchaseInvoice();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.purchaseInvoiceService.updatePurchaseInvoice(editing.id, payload)
      : this.purchaseInvoiceService.createPurchaseInvoice(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingPurchaseInvoice.set(null);
        void this.alertService.success(
          editing ? 'Purchase invoice updated.' : 'Purchase invoice created.'
        );
        this.loadPurchaseInvoices();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save purchase invoice.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: PurchaseInvoice): void {
    this.deletingPurchaseInvoice.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingPurchaseInvoice.set(null);
  }

  executeDelete(): void {
    const target = this.deletingPurchaseInvoice();
    if (!target) return;
    this.saving.set(true);

    this.purchaseInvoiceService
      .deletePurchaseInvoice(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingPurchaseInvoice.set(null);
          void this.alertService.success('Purchase invoice deleted.');
          this.loadPurchaseInvoices();
        },
        error: () => {
          this.deletingPurchaseInvoice.set(null);
          this.errorMessage.set('Failed to delete purchase invoice.');
        },
      });
  }

  private getStatusVariant(status: string): string {
    switch ((status || '').toLowerCase()) {
      case 'paid':
        return 'success';
      case 'partial':
      case 'pending':
        return 'warning';
      case 'overdue':
      case 'cancelled':
        return 'danger';
      default:
        return 'neutral';
    }
  }
}
