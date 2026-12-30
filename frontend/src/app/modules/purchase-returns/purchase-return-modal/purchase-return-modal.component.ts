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
  PurchaseReturn,
  SavePurchaseReturnPayload,
} from '../../../models/purchase-return.model';
import { ApiService } from '../../../services/api.service';
import { PurchaseInvoiceService } from '../../../services/purchase-invoice.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import { DatePickerComponent } from '../../../shared/components/date-picker/date-picker.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

interface CompanyOptionRaw {
  companyId: number;
  companyName: string;
}

@Component({
  selector: 'app-purchase-return-modal',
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
      <div class="pr-modal-backdrop" (click)="close.emit()">
        <div class="pr-modal" (click)="$event.stopPropagation()">
          <div class="pr-modal-head">
            <h3>{{ purchaseReturn ? 'Edit Purchase Return' : 'Add Purchase Return' }}</h3>
            <button type="button" class="pr-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="pr-modal-body" (ngSubmit)="onSubmit()">
            <div class="pr-grid">
              <label class="pr-field">
                <span>Debit Note No *</span>
                <input
                  type="text"
                  [(ngModel)]="debitNoteNo"
                  name="debitNoteNo"
                  placeholder="e.g. DN-2026-001"
                  maxlength="50"
                  required
                />
              </label>

              <label class="pr-field">
                <span>Return Date *</span>
                <app-date-picker [(ngModel)]="returnDate" name="returnDate" />
              </label>

              <div class="pr-field">
                <span>Company *</span>
                <app-dropdown
                  [staticOptions]="companyOptions()"
                  placeholder="Select company"
                  [selectedItems]="selectedCompanyItems"
                  (selectionChange)="onCompanyChange($event)"
                />
              </div>

              <div class="pr-field">
                <span>Purchase Invoice *</span>
                <app-dropdown
                  [staticOptions]="invoiceOptions()"
                  placeholder="Select purchase invoice"
                  [selectedItems]="selectedInvoiceItems"
                  (selectionChange)="onInvoiceChange($event)"
                />
              </div>

              <label class="pr-field pr-full">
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
            </div>

            <label class="pr-field">
              <span>Reason</span>
              <textarea
                [(ngModel)]="reason"
                name="reason"
                rows="3"
                placeholder="Reason for return..."
              ></textarea>
            </label>

            <div class="pr-modal-actions">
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
                [label]="purchaseReturn ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .pr-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .pr-modal {
        width: 100%;
        max-width: 560px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .pr-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .pr-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .pr-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .pr-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .pr-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      .pr-full {
        grid-column: 1 / -1;
      }
      @media (max-width: 560px) {
        .pr-grid {
          grid-template-columns: 1fr;
        }
      }
      .pr-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .pr-field input[type='text'],
      .pr-field input[type='number'],
      .pr-field textarea {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
        font-family: inherit;
      }
      .pr-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class PurchaseReturnModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);
  private readonly purchaseInvoiceService = inject(PurchaseInvoiceService);

  @Input() open = false;
  @Input() saving = false;
  @Input() purchaseReturn: PurchaseReturn | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SavePurchaseReturnPayload>();

  readonly companyOptions = signal<SingleDropdownOption[]>([]);
  readonly invoiceOptions = signal<SingleDropdownOption[]>([]);

  debitNoteNo = '';
  returnDate = this.getTodayIso();
  companyId: number | null = null;
  purchaseInvoiceId: number | null = null;
  totalAmount = 0;
  reason = '';

  get selectedCompanyItems(): SingleDropdownOption[] {
    if (!this.companyId) return [];
    const found = this.companyOptions().find((o) => o.id === this.companyId);
    return found ? [found] : [{ id: this.companyId, label: `Company #${this.companyId}` }];
  }

  get selectedInvoiceItems(): SingleDropdownOption[] {
    if (!this.purchaseInvoiceId) return [];
    const found = this.invoiceOptions().find((o) => o.id === this.purchaseInvoiceId);
    return found
      ? [found]
      : [{ id: this.purchaseInvoiceId, label: `Invoice #${this.purchaseInvoiceId}` }];
  }

  ngOnInit(): void {
    this.api
      .get<{ data?: CompanyOptionRaw[] }>('/web/companies?limit=100')
      .subscribe({
        next: (res) => {
          const list = (res?.data ?? []).map((c) => ({
            id: Number(c.companyId),
            label: c.companyName || `Company #${c.companyId}`,
          }));
          this.companyOptions.set(list);
        },
      });

    this.purchaseInvoiceService.getPurchaseInvoices({ limit: 100 }).subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((inv) => ({
          id: Number(inv.id),
          label: inv.invoiceNo || `Invoice #${inv.id}`,
        }));
        this.invoiceOptions.set(list);
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['purchaseReturn']) {
      if (this.purchaseReturn) {
        this.debitNoteNo = this.purchaseReturn.debitNoteNo;
        this.returnDate = this.purchaseReturn.returnDate || this.getTodayIso();
        this.companyId = this.purchaseReturn.companyId;
        this.purchaseInvoiceId = this.purchaseReturn.purchaseInvoiceId;
        this.totalAmount = Number(this.purchaseReturn.totalAmount ?? 0);
        this.reason = this.purchaseReturn.reason || '';
      } else if (this.open) {
        this.debitNoteNo = '';
        this.returnDate = this.getTodayIso();
        this.companyId = null;
        this.purchaseInvoiceId = null;
        this.totalAmount = 0;
        this.reason = '';
      }
    }
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.companyId = items[0]?.id ?? null;
  }

  onInvoiceChange(items: SingleDropdownOption[]): void {
    this.purchaseInvoiceId = items[0]?.id ?? null;
  }

  onSubmit(): void {
    const trimmedDebitNote = this.debitNoteNo.trim();
    if (!trimmedDebitNote || !this.companyId || !this.purchaseInvoiceId || !this.returnDate) {
      return;
    }

    const companyName =
      this.companyOptions().find((c) => c.id === Number(this.companyId))?.label ?? null;
    const invoiceNo =
      this.invoiceOptions().find((i) => i.id === Number(this.purchaseInvoiceId))?.label ?? null;

    this.save.emit({
      debitNoteNo: trimmedDebitNote,
      returnDate: this.returnDate,
      companyId: Number(this.companyId),
      companyName,
      purchaseInvoiceId: Number(this.purchaseInvoiceId),
      invoiceNo,
      totalAmount: Number(this.totalAmount || 0),
      reason: this.reason.trim(),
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
