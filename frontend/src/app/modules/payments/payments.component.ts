import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { Payment, SavePaymentPayload } from '../../models/payment.model';
import { AlertService } from '../../services/alert.service';
import { PaymentService } from '../../services/payment.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { PaymentModalComponent } from './payment-modal/payment-modal.component';

@Component({
  selector: 'app-payments',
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
    PaymentModalComponent,
  ],
  templateUrl: './payments.component.html',
  styleUrl: './payments.component.scss',
})
export class PaymentsComponent implements OnInit {
  private readonly paymentService = inject(PaymentService);
  private readonly alertService = inject(AlertService);

  readonly partyTypeOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Parties' },
    { id: 1, label: 'customer' },
    { id: 2, label: 'supplier' },
  ];

  readonly paymentTypeOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Types' },
    { id: 1, label: 'receipt' },
    { id: 2, label: 'payout' },
    { id: 3, label: 'advance' },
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

  readonly payments = signal<Payment[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly partyTypeFilter = signal<'' | 'customer' | 'supplier'>('');
  readonly paymentTypeFilter = signal<'' | 'receipt' | 'payout' | 'advance'>('');
  readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingPayment = signal<Payment | null>(null);
  readonly deletingPayment = signal<Payment | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'paymentDateDisplay', label: 'Payment Date' },
    { key: 'companyId', label: 'Company ID' },
    { key: 'partyType', label: 'Party Type', type: 'badge' },
    { key: 'partyId', label: 'Party ID' },
    { key: 'paymentType', label: 'Payment Type', type: 'badge' },
    { key: 'amount', label: 'Amount' },
    { key: 'paymentMode', label: 'Mode' },
    { key: 'referenceDisplay', label: 'Reference No' },
    { key: 'statusLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.payments().map((p, idx) => ({
      ...p,
      rowNo: start + idx + 1,
      referenceDisplay: p.referenceNo || '—',
      partyTypeVariant: p.partyType === 'customer' ? 'info' : 'warning',
      paymentTypeVariant:
        p.paymentType === 'receipt' ? 'success' : p.paymentType === 'payout' ? 'danger' : 'neutral',
      statusLabel: p.isActive ? 'Active' : 'Inactive',
      statusLabelVariant: p.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedPartyTypeItems(): SingleDropdownOption[] {
    const current = this.partyTypeFilter();
    if (!current) return [this.partyTypeOptions[0]];
    return this.partyTypeOptions.filter((o) => o.label === current);
  }

  get selectedPaymentTypeItems(): SingleDropdownOption[] {
    const current = this.paymentTypeFilter();
    if (!current) return [this.paymentTypeOptions[0]];
    return this.paymentTypeOptions.filter((o) => o.label === current);
  }

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    const id = current === 'active' ? 1 : current === 'inactive' ? 2 : 0;
    return this.statusOptions.filter((o) => o.id === id);
  }

  ngOnInit(): void {
    this.loadPayments();
  }

  loadPayments(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.paymentService
      .getPayments({
        search: this.search(),
        partyType: this.partyTypeFilter(),
        paymentType: this.paymentTypeFilter(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.payments.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load payments.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadPayments();
  }

  onPartyTypeDropdownChange(items: SingleDropdownOption[]): void {
    const selected = items[0];
    this.partyTypeFilter.set(
      !selected || selected.id === 0 ? '' : (selected.label as 'customer' | 'supplier')
    );
    this.page.set(1);
    this.loadPayments();
  }

  onPaymentTypeDropdownChange(items: SingleDropdownOption[]): void {
    const selected = items[0];
    this.paymentTypeFilter.set(
      !selected || selected.id === 0
        ? ''
        : (selected.label as 'receipt' | 'payout' | 'advance')
    );
    this.page.set(1);
    this.loadPayments();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.statusFilter.set(this.statusIdMap[id] ?? 'all');
    this.page.set(1);
    this.loadPayments();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadPayments();
  }

  openAddModal(): void {
    this.editingPayment.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: Payment): void {
    this.editingPayment.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingPayment.set(null);
  }

  savePayment(payload: SavePaymentPayload): void {
    const editing = this.editingPayment();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.paymentService.updatePayment(editing.id, payload)
      : this.paymentService.createPayment(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingPayment.set(null);
        void this.alertService.success(
          editing ? 'Payment updated.' : 'Payment created.'
        );
        this.loadPayments();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save payment.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: Payment): void {
    this.deletingPayment.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingPayment.set(null);
  }

  executeDelete(): void {
    const target = this.deletingPayment();
    if (!target) return;
    this.saving.set(true);

    this.paymentService
      .deletePayment(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingPayment.set(null);
          void this.alertService.success('Payment deleted.');
          this.loadPayments();
        },
        error: () => {
          this.deletingPayment.set(null);
          this.errorMessage.set('Failed to delete payment.');
        },
      });
  }
}
