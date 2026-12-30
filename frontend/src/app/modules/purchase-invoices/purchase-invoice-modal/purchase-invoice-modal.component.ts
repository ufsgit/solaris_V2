import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  PurchaseInvoice,
  SavePurchaseInvoicePayload,
} from '../../../models/purchase-invoice.model';
import { SupplierService } from '../../../services/supplier.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import { DatePickerComponent } from '../../../shared/components/date-picker/date-picker.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

@Component({
  selector: 'app-purchase-invoice-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ActionButtonComponent,
    DatePickerComponent,
    DropdownComponent,
  ],
  template: `
    @if (open) {
      <div class="pi-modal-backdrop" (click)="close.emit()">
        <div class="pi-modal" (click)="$event.stopPropagation()">
          <div class="pi-modal-head">
            <h3>{{ purchaseInvoice ? 'Edit Purchase Invoice' : 'Add Purchase Invoice' }}</h3>
            <button type="button" class="pi-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="pi-modal-body" (ngSubmit)="onSubmit()">
            <div class="pi-grid">
              <label class="pi-field">
                <span>Invoice No *</span>
                <input
                  type="text"
                  [(ngModel)]="invoiceNo"
                  name="invoiceNo"
                  placeholder="e.g. INV-2026-001"
                  maxlength="100"
                  required
                />
              </label>

              <label class="pi-field">
                <span>Invoice Date *</span>
                <app-date-picker [(ngModel)]="invoiceDate" name="invoiceDate" />
              </label>

              <div class="pi-field">
                <span>Company *</span>
                <app-dropdown
                  type="company"
                  placeholder="Select Company"
                  [selectedItems]="selectedCompanyItems"
                  (selectionChange)="onCompanyChange($event)"
                />
              </div>

              <div class="pi-field">
                <span>Supplier *</span>
                <app-dropdown
                  [staticOptions]="supplierOptions()"
                  placeholder="Select Supplier"
                  [selectedItems]="selectedSupplierItems"
                  (selectionChange)="onSupplierChange($event)"
                />
              </div>

              <label class="pi-field">
                <span>GRN ID</span>
                <input
                  type="number"
                  [(ngModel)]="grnId"
                  name="grnId"
                  min="1"
                  placeholder="Optional GRN ID"
                />
              </label>

              <label class="pi-field">
                <span>Tax Amount</span>
                <input
                  type="number"
                  [(ngModel)]="taxAmount"
                  name="taxAmount"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                />
              </label>

              <label class="pi-field">
                <span>Total Amount</span>
                <input
                  type="number"
                  [(ngModel)]="totalAmount"
                  name="totalAmount"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                />
              </label>

              <label class="pi-field">
                <span>Paid Amount</span>
                <input
                  type="number"
                  [(ngModel)]="paidAmount"
                  name="paidAmount"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                />
              </label>
            </div>

            <div class="pi-field">
              <span>Status</span>
              <app-dropdown
                [staticOptions]="statusOptions"
                placeholder="Select status"
                [selectedItems]="selectedStatusItems"
                (selectionChange)="onStatusChange($event)"
              />
            </div>

            <div class="pi-modal-actions">
              <app-action-button
                variant="secondary"
                [fullWidth]="false"
                label="Cancel"
                (pressed)="close.emit()"
              ></app-action-button>
              <app-action-button
                type="submit"
                variant="primary"
                [fullWidth]="false"
                [disabled]="saving"
                [label]="purchaseInvoice ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .pi-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .pi-modal {
        width: 100%;
        max-width: 560px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .pi-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .pi-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .pi-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .pi-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .pi-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 560px) {
        .pi-grid {
          grid-template-columns: 1fr;
        }
      }
      .pi-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .pi-field input[type='text'],
      .pi-field input[type='number'] {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .pi-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class PurchaseInvoiceModalComponent implements OnInit, OnChanges {
  private readonly supplierService = inject(SupplierService);

  @Input() open = false;
  @Input() saving = false;
  @Input() purchaseInvoice: PurchaseInvoice | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SavePurchaseInvoicePayload>();

  readonly supplierOptions = signal<SingleDropdownOption[]>([]);

  readonly statusOptions: SingleDropdownOption[] = [
    { id: 1, label: 'pending' },
    { id: 2, label: 'partial' },
    { id: 3, label: 'paid' },
    { id: 4, label: 'overdue' },
    { id: 5, label: 'cancelled' },
  ];

  invoiceNo = '';
  invoiceDate = this.getTodayIso();
  companyId: number | null = null;
  companyName: string | null = null;
  supplierId: number | null = null;
  supplierName: string | null = null;
  grnId: number | null = null;
  taxAmount = 0;
  totalAmount = 0;
  paidAmount = 0;
  status = 'pending';

  selectedCompanyItems: SingleDropdownOption[] = [];
  selectedSupplierItems: SingleDropdownOption[] = [];

  get selectedStatusItems(): SingleDropdownOption[] {
    return this.statusOptions.filter((o) => o.label === this.status);
  }

  ngOnInit(): void {
    this.supplierService.getSuppliers({ status: 'active', limit: 200 }).subscribe({
      next: (res) => {
        this.supplierOptions.set(
          (res.data ?? []).map((s) => ({ id: s.id, label: s.name }))
        );
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['purchaseInvoice']) {
      if (this.purchaseInvoice) {
        this.invoiceNo = this.purchaseInvoice.invoiceNo;
        this.invoiceDate = this.purchaseInvoice.invoiceDate || this.getTodayIso();
        this.companyId = this.purchaseInvoice.companyId;
        this.companyName = this.purchaseInvoice.companyName ?? null;
        this.supplierId = this.purchaseInvoice.supplierId;
        this.supplierName = this.purchaseInvoice.supplierName ?? null;
        this.grnId = this.purchaseInvoice.grnId ?? null;
        this.taxAmount = Number(this.purchaseInvoice.taxAmount ?? 0);
        this.totalAmount = Number(this.purchaseInvoice.totalAmount ?? 0);
        this.paidAmount = Number(this.purchaseInvoice.paidAmount ?? 0);
        this.status = this.purchaseInvoice.status || 'pending';

        this.selectedCompanyItems = this.companyId
          ? [{ id: this.companyId, label: this.companyName || `Company #${this.companyId}` }]
          : [];
        const matchedSup = this.supplierOptions().find((s) => Number(s.id) === this.supplierId);
        this.selectedSupplierItems = this.supplierId
          ? [matchedSup ?? { id: this.supplierId, label: this.supplierName || `Supplier #${this.supplierId}` }]
          : [];
      } else if (this.open) {
        this.invoiceNo = '';
        this.invoiceDate = this.getTodayIso();
        this.companyId = null;
        this.companyName = null;
        this.supplierId = null;
        this.supplierName = null;
        this.grnId = null;
        this.taxAmount = 0;
        this.totalAmount = 0;
        this.paidAmount = 0;
        this.status = 'pending';
        this.selectedCompanyItems = [];
        this.selectedSupplierItems = [];
      }
    }
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.selectedCompanyItems = items;
    this.companyId = items[0] ? Number(items[0].id) : null;
    this.companyName = items[0]?.label ?? null;
  }

  onSupplierChange(items: SingleDropdownOption[]): void {
    this.selectedSupplierItems = items;
    this.supplierId = items[0] ? Number(items[0].id) : null;
    this.supplierName = items[0]?.label ?? null;
  }

  onStatusChange(items: SingleDropdownOption[]): void {
    this.status = items[0]?.label || 'pending';
  }

  onSubmit(): void {
    const trimmedInvoiceNo = this.invoiceNo.trim();
    if (!trimmedInvoiceNo || !this.companyId || !this.supplierId || !this.invoiceDate) {
      return;
    }

    this.save.emit({
      invoiceNo: trimmedInvoiceNo,
      invoiceDate: this.invoiceDate,
      companyId: Number(this.companyId),
      companyName: this.companyName,
      supplierId: Number(this.supplierId),
      supplierName: this.supplierName,
      grnId: this.grnId !== null && this.grnId !== undefined && this.grnId !== ('' as unknown as number)
        ? Number(this.grnId)
        : null,
      taxAmount: Number(this.taxAmount || 0),
      totalAmount: Number(this.totalAmount || 0),
      paidAmount: Number(this.paidAmount || 0),
      status: this.status || 'pending',
    });
  }

  private getTodayIso(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
