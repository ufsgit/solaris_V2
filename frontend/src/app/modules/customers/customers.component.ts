import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { Customer, SaveCustomerPayload } from '../../models/customer.model';
import { AlertService } from '../../services/alert.service';
import { CustomerService } from '../../services/customer.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { CustomerModalComponent } from './customer-modal/customer-modal.component';

@Component({
  selector: 'app-customers',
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
    CustomerModalComponent,
  ],
  templateUrl: './customers.component.html',
  styleUrl: './customers.component.scss',
})
export class CustomersComponent implements OnInit {
  private readonly customerService = inject(CustomerService);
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

  readonly customers = signal<Customer[]>([]);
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
  readonly editingCustomer = signal<Customer | null>(null);
  readonly deletingCustomer = signal<Customer | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'name', label: 'Customer Name' },
    { key: 'companyId', label: 'Company ID' },
    { key: 'leadDisplay', label: 'Lead ID' },
    { key: 'gstDisplay', label: 'GST No' },
    { key: 'phoneDisplay', label: 'Phone' },
    { key: 'emailDisplay', label: 'Email' },
    { key: 'openingBalance', label: 'Opening Bal.' },
    { key: 'currentBalance', label: 'Current Bal.' },
    { key: 'statusLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.customers().map((cus, idx) => ({
      ...cus,
      rowNo: start + idx + 1,
      leadDisplay: cus.leadId ?? '—',
      gstDisplay: cus.gstNo || '—',
      phoneDisplay: cus.phone || '—',
      emailDisplay: cus.email || '—',
      statusLabel: cus.isActive ? 'Active' : 'Inactive',
      statusLabelVariant: cus.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    const id = current === 'active' ? 1 : current === 'inactive' ? 2 : 0;
    return this.statusOptions.filter((o) => o.id === id);
  }

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.customerService
      .getCustomers({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.customers.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load customers.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadCustomers();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.statusFilter.set(this.statusIdMap[id] ?? 'all');
    this.page.set(1);
    this.loadCustomers();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadCustomers();
  }

  openAddModal(): void {
    this.editingCustomer.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: Customer): void {
    this.editingCustomer.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingCustomer.set(null);
  }

  saveCustomer(payload: SaveCustomerPayload): void {
    const editing = this.editingCustomer();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.customerService.updateCustomer(editing.id, payload)
      : this.customerService.createCustomer(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingCustomer.set(null);
        void this.alertService.success(
          editing ? 'Customer updated.' : 'Customer created.'
        );
        this.loadCustomers();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save customer.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: Customer): void {
    this.deletingCustomer.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingCustomer.set(null);
  }

  executeDelete(): void {
    const target = this.deletingCustomer();
    if (!target) return;
    this.saving.set(true);

    this.customerService
      .deleteCustomer(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingCustomer.set(null);
          void this.alertService.success('Customer deleted.');
          this.loadCustomers();
        },
        error: () => {
          this.deletingCustomer.set(null);
          this.errorMessage.set('Failed to delete customer.');
        },
      });
  }
}
