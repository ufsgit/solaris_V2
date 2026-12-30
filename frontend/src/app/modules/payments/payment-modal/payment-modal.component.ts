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
  Payment,
  PaymentPartyType,
  PaymentType,
  SavePaymentPayload,
} from '../../../models/payment.model';
import { ApiService } from '../../../services/api.service';
import { CustomerService } from '../../../services/customer.service';
import { SupplierService } from '../../../services/supplier.service';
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
  selector: 'app-payment-modal',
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
      <div class="pay-modal-backdrop" (click)="close.emit()">
        <div class="pay-modal" (click)="$event.stopPropagation()">
          <div class="pay-modal-head">
            <h3>{{ payment ? 'Edit Payment' : 'Add Payment' }}</h3>
            <button type="button" class="pay-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="pay-modal-body" (ngSubmit)="onSubmit()">
            <div class="pay-grid">
              <div class="pay-field">
                <span>Company *</span>
                <app-dropdown
                  [staticOptions]="companyOptions()"
                  placeholder="Select company"
                  [selectedItems]="selectedCompanyItems"
                  (selectionChange)="onCompanyChange($event)"
                />
              </div>

              <div class="pay-field">
                <span>Payment Type *</span>
                <app-dropdown
                  [staticOptions]="paymentTypeOptions"
                  placeholder="Select payment type"
                  [selectedItems]="selectedPaymentTypeItems"
                  (selectionChange)="onPaymentTypeChange($event)"
                />
              </div>

              <div class="pay-field">
                <span>Party Type *</span>
                <app-dropdown
                  [staticOptions]="partyTypeOptions"
                  placeholder="Select party type"
                  [selectedItems]="selectedPartyTypeItems"
                  (selectionChange)="onPartyTypeChange($event)"
                />
              </div>

              <div class="pay-field">
                <span>{{ partyType === 'customer' ? 'Customer *' : 'Supplier *' }}</span>
                <app-dropdown
                  [staticOptions]="activePartyOptions"
                  [placeholder]="partyType === 'customer' ? 'Select customer' : 'Select supplier'"
                  [selectedItems]="selectedPartyItems"
                  (selectionChange)="onPartyChange($event)"
                />
              </div>

              <label class="pay-field">
                <span>Amount *</span>
                <input
                  type="number"
                  [(ngModel)]="amount"
                  name="amount"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  required
                />
              </label>

              <label class="pay-field">
                <span>Payment Date *</span>
                <app-date-picker [(ngModel)]="paymentDate" name="paymentDate" />
              </label>

              <label class="pay-field">
                <span>Payment Mode *</span>
                <input
                  type="text"
                  [(ngModel)]="paymentMode"
                  name="paymentMode"
                  placeholder="e.g. Cash, Bank Transfer, UPI"
                  maxlength="50"
                  required
                />
              </label>

              <label class="pay-field">
                <span>Reference No</span>
                <input
                  type="text"
                  [(ngModel)]="referenceNo"
                  name="referenceNo"
                  placeholder="Optional reference no"
                  maxlength="100"
                />
              </label>
            </div>

            <label class="pay-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="pay-modal-actions">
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
                [label]="payment ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .pay-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .pay-modal {
        width: 100%;
        max-width: 580px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .pay-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .pay-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .pay-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .pay-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .pay-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 560px) {
        .pay-grid {
          grid-template-columns: 1fr;
        }
      }
      .pay-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .pay-field input[type='text'],
      .pay-field input[type='number'] {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .pay-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .pay-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class PaymentModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);
  private readonly customerService = inject(CustomerService);
  private readonly supplierService = inject(SupplierService);

  @Input() open = false;
  @Input() saving = false;
  @Input() payment: Payment | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SavePaymentPayload>();

  readonly companyOptions = signal<SingleDropdownOption[]>([]);
  readonly customerOptions = signal<SingleDropdownOption[]>([]);
  readonly supplierOptions = signal<SingleDropdownOption[]>([]);

  readonly partyTypeOptions: SingleDropdownOption[] = [
    { id: 1, label: 'customer' },
    { id: 2, label: 'supplier' },
  ];

  readonly paymentTypeOptions: SingleDropdownOption[] = [
    { id: 1, label: 'receipt' },
    { id: 2, label: 'payout' },
    { id: 3, label: 'advance' },
  ];

  companyId: number | null = null;
  partyType: PaymentPartyType = 'customer';
  partyId: number | null = null;
  paymentType: PaymentType = 'receipt';
  amount = 0;
  paymentMode = '';
  paymentDate = this.getTodayIso();
  referenceNo = '';
  isActive = true;

  get activePartyOptions(): SingleDropdownOption[] {
    return this.partyType === 'customer' ? this.customerOptions() : this.supplierOptions();
  }

  get selectedCompanyItems(): SingleDropdownOption[] {
    if (!this.companyId) return [];
    const found = this.companyOptions().find((o) => o.id === this.companyId);
    return found ? [found] : [{ id: this.companyId, label: `Company #${this.companyId}` }];
  }

  get selectedPartyTypeItems(): SingleDropdownOption[] {
    return this.partyTypeOptions.filter((o) => o.label === this.partyType);
  }

  get selectedPaymentTypeItems(): SingleDropdownOption[] {
    return this.paymentTypeOptions.filter((o) => o.label === this.paymentType);
  }

  get selectedPartyItems(): SingleDropdownOption[] {
    if (!this.partyId) return [];
    const found = this.activePartyOptions.find((o) => o.id === this.partyId);
    if (found) return [found];
    const prefix = this.partyType === 'customer' ? 'Customer' : 'Supplier';
    return [{ id: this.partyId, label: `${prefix} #${this.partyId}` }];
  }

  ngOnInit(): void {
    this.api.get<{ data?: CompanyOptionRaw[] }>('/web/companies?limit=100').subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((c) => ({
          id: Number(c.companyId),
          label: c.companyName || `Company #${c.companyId}`,
        }));
        this.companyOptions.set(list);
      },
    });

    this.customerService.getCustomers({ limit: 100 }).subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((c) => ({
          id: Number(c.id),
          label: c.name || `Customer #${c.id}`,
        }));
        this.customerOptions.set(list);
      },
    });

    this.supplierService.getSuppliers({ limit: 100 }).subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((s) => ({
          id: Number(s.id),
          label: s.name || `Supplier #${s.id}`,
        }));
        this.supplierOptions.set(list);
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['payment']) {
      if (this.payment) {
        this.companyId = this.payment.companyId;
        this.partyType = this.payment.partyType;
        this.partyId = this.payment.partyId;
        this.paymentType = this.payment.paymentType;
        this.amount = Number(this.payment.amount ?? 0);
        this.paymentMode = this.payment.paymentMode || '';
        this.paymentDate = this.payment.paymentDate || this.getTodayIso();
        this.referenceNo = this.payment.referenceNo || '';
        this.isActive = this.payment.isActive;
      } else if (this.open) {
        this.companyId = null;
        this.partyType = 'customer';
        this.partyId = null;
        this.paymentType = 'receipt';
        this.amount = 0;
        this.paymentMode = '';
        this.paymentDate = this.getTodayIso();
        this.referenceNo = '';
        this.isActive = true;
      }
    }
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.companyId = items[0]?.id ?? null;
  }

  onPartyTypeChange(items: SingleDropdownOption[]): void {
    const next = (items[0]?.label as PaymentPartyType) || 'customer';
    if (next !== this.partyType) {
      this.partyType = next;
      this.partyId = null;
    }
  }

  onPartyChange(items: SingleDropdownOption[]): void {
    this.partyId = items[0]?.id ?? null;
  }

  onPaymentTypeChange(items: SingleDropdownOption[]): void {
    this.paymentType = (items[0]?.label as PaymentType) || 'receipt';
  }

  onSubmit(): void {
    const trimmedMode = this.paymentMode.trim();
    if (!this.companyId || !this.partyId || !trimmedMode || !this.paymentDate) return;

    const companyName =
      this.companyOptions().find((c) => Number(c.id) === Number(this.companyId))?.label ?? null;
    const partyList =
      this.partyType === 'customer' ? this.customerOptions() : this.supplierOptions();
    const partyName =
      partyList.find((p) => Number(p.id) === Number(this.partyId))?.label ?? null;

    this.save.emit({
      companyId: Number(this.companyId),
      companyName,
      partyType: this.partyType,
      partyId: Number(this.partyId),
      partyName,
      paymentType: this.paymentType,
      amount: Number(this.amount || 0),
      paymentMode: trimmedMode,
      paymentDate: this.paymentDate,
      referenceNo: this.referenceNo.trim(),
      isActive: this.isActive,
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
