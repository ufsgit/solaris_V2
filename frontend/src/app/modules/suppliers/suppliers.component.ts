import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { SaveSupplierPayload, Supplier } from '../../models/supplier.model';
import { AlertService } from '../../services/alert.service';
import { SupplierService } from '../../services/supplier.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { SupplierModalComponent } from './supplier-modal/supplier-modal.component';

@Component({
  selector: 'app-suppliers',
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
    SupplierModalComponent,
  ],
  templateUrl: './suppliers.component.html',
  styleUrl: './suppliers.component.scss',
})
export class SuppliersComponent implements OnInit {
  private readonly supplierService = inject(SupplierService);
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

  readonly suppliers = signal<Supplier[]>([]);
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
  readonly editingSupplier = signal<Supplier | null>(null);
  readonly deletingSupplier = signal<Supplier | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'name', label: 'Supplier Name' },
    { key: 'companyName', label: 'Company Name' },
    { key: 'gstDisplay', label: 'GST No' },
    { key: 'phoneDisplay', label: 'Phone' },
    { key: 'emailDisplay', label: 'Email' },
    { key: 'openingBalance', label: 'Opening Bal.' },
    { key: 'currentBalance', label: 'Current Bal.' },
    { key: 'statusLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.suppliers().map((sup, idx) => ({
      ...sup,
      rowNo: start + idx + 1,
      gstDisplay: sup.gstNo || '—',
      phoneDisplay: sup.phone || '—',
      emailDisplay: sup.email || '—',
      statusLabel: sup.isActive ? 'Active' : 'Inactive',
      statusLabelVariant: sup.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    const id = current === 'active' ? 1 : current === 'inactive' ? 2 : 0;
    return this.statusOptions.filter((o) => o.id === id);
  }

  ngOnInit(): void {
    this.loadSuppliers();
  }

  loadSuppliers(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.supplierService
      .getSuppliers({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.suppliers.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load suppliers.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadSuppliers();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.statusFilter.set(this.statusIdMap[id] ?? 'all');
    this.page.set(1);
    this.loadSuppliers();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadSuppliers();
  }

  openAddModal(): void {
    this.editingSupplier.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: Supplier): void {
    this.editingSupplier.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingSupplier.set(null);
  }

  saveSupplier(payload: SaveSupplierPayload): void {
    const editing = this.editingSupplier();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.supplierService.updateSupplier(editing.id, payload)
      : this.supplierService.createSupplier(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingSupplier.set(null);
        void this.alertService.success(
          editing ? 'Supplier updated.' : 'Supplier created.'
        );
        this.loadSuppliers();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save supplier.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: Supplier): void {
    this.deletingSupplier.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingSupplier.set(null);
  }

  executeDelete(): void {
    const target = this.deletingSupplier();
    if (!target) return;
    this.saving.set(true);

    this.supplierService
      .deleteSupplier(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingSupplier.set(null);
          void this.alertService.success('Supplier deleted.');
          this.loadSuppliers();
        },
        error: () => {
          this.deletingSupplier.set(null);
          this.errorMessage.set('Failed to delete supplier.');
        },
      });
  }
}
