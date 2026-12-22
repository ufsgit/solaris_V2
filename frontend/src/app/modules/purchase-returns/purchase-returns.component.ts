import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  PurchaseReturn,
  SavePurchaseReturnPayload,
} from '../../models/purchase-return.model';
import { AlertService } from '../../services/alert.service';
import { PurchaseReturnService } from '../../services/purchase-return.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import { PurchaseReturnModalComponent } from './purchase-return-modal/purchase-return-modal.component';

@Component({
  selector: 'app-purchase-returns',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    ActionButtonComponent,
    ConfirmModalComponent,
    DataTableComponent,
    DebouncedSearchComponent,
    PurchaseReturnModalComponent,
  ],
  templateUrl: './purchase-returns.component.html',
  styleUrl: './purchase-returns.component.scss',
})
export class PurchaseReturnsComponent implements OnInit {
  private readonly purchaseReturnService = inject(PurchaseReturnService);
  private readonly alertService = inject(AlertService);

  readonly purchaseReturns = signal<PurchaseReturn[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingPurchaseReturn = signal<PurchaseReturn | null>(null);
  readonly deletingPurchaseReturn = signal<PurchaseReturn | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'debitNoteNo', label: 'Debit Note No' },
    { key: 'returnDateDisplay', label: 'Return Date' },
    { key: 'companyId', label: 'Company ID' },
    { key: 'purchaseInvoiceId', label: 'Invoice ID' },
    { key: 'totalAmount', label: 'Total Amount' },
    { key: 'reasonDisplay', label: 'Reason' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.purchaseReturns().map((pr, idx) => ({
      ...pr,
      rowNo: start + idx + 1,
      reasonDisplay: pr.reason || '—',
    }));
  });

  ngOnInit(): void {
    this.loadPurchaseReturns();
  }

  loadPurchaseReturns(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.purchaseReturnService
      .getPurchaseReturns({
        search: this.search(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.purchaseReturns.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load purchase returns.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadPurchaseReturns();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadPurchaseReturns();
  }

  openAddModal(): void {
    this.editingPurchaseReturn.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: PurchaseReturn): void {
    this.editingPurchaseReturn.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingPurchaseReturn.set(null);
  }

  savePurchaseReturn(payload: SavePurchaseReturnPayload): void {
    const editing = this.editingPurchaseReturn();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.purchaseReturnService.updatePurchaseReturn(editing.id, payload)
      : this.purchaseReturnService.createPurchaseReturn(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingPurchaseReturn.set(null);
        void this.alertService.success(
          editing ? 'Purchase return updated.' : 'Purchase return created.'
        );
        this.loadPurchaseReturns();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save purchase return.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: PurchaseReturn): void {
    this.deletingPurchaseReturn.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingPurchaseReturn.set(null);
  }

  executeDelete(): void {
    const target = this.deletingPurchaseReturn();
    if (!target) return;
    this.saving.set(true);

    this.purchaseReturnService
      .deletePurchaseReturn(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingPurchaseReturn.set(null);
          void this.alertService.success('Purchase return deleted.');
          this.loadPurchaseReturns();
        },
        error: () => {
          this.deletingPurchaseReturn.set(null);
          this.errorMessage.set('Failed to delete purchase return.');
        },
      });
  }
}
