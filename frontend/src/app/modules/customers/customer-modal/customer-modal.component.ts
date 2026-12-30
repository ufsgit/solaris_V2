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
import { Customer, SaveCustomerPayload } from '../../../models/customer.model';
import { ApiService } from '../../../services/api.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

interface CompanyOptionRaw {
  companyId: number;
  companyName: string;
}

interface LeadOptionRaw {
  id: number;
  leadName: string;
}

@Component({
  selector: 'app-customer-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="cus-modal-backdrop" (click)="close.emit()">
        <div class="cus-modal" (click)="$event.stopPropagation()">
          <div class="cus-modal-head">
            <h3>{{ customer ? 'Edit Customer' : 'Add Customer' }}</h3>
            <button type="button" class="cus-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="cus-modal-body" (ngSubmit)="onSubmit()">
            <div class="cus-grid">
              <div class="cus-field">
                <span>Company *</span>
                <app-dropdown
                  [staticOptions]="companyOptions()"
                  placeholder="Select company"
                  [selectedItems]="selectedCompanyItems"
                  (selectionChange)="onCompanyChange($event)"
                />
              </div>

              <div class="cus-field">
                <span>Lead (Optional)</span>
                <app-dropdown
                  [staticOptions]="leadOptions()"
                  placeholder="Select lead"
                  [selectedItems]="selectedLeadItems"
                  (selectionChange)="onLeadChange($event)"
                />
              </div>

              <label class="cus-field">
                <span>Customer Name *</span>
                <input
                  type="text"
                  [(ngModel)]="name"
                  name="name"
                  placeholder="Enter customer name"
                  maxlength="255"
                  required
                />
              </label>

              <label class="cus-field">
                <span>GST No</span>
                <input
                  type="text"
                  [(ngModel)]="gstNo"
                  name="gstNo"
                  placeholder="e.g. 27ABCDE1234F1Z5"
                  maxlength="50"
                />
              </label>

              <label class="cus-field">
                <span>Phone</span>
                <input
                  type="text"
                  [(ngModel)]="phone"
                  name="phone"
                  placeholder="Phone number"
                  maxlength="20"
                />
              </label>

              <label class="cus-field">
                <span>Email</span>
                <input
                  type="email"
                  [(ngModel)]="email"
                  name="email"
                  placeholder="customer@example.com"
                  maxlength="255"
                />
              </label>

              <label class="cus-field">
                <span>Opening Balance</span>
                <input
                  type="number"
                  [(ngModel)]="openingBalance"
                  name="openingBalance"
                  step="0.01"
                  placeholder="0.00"
                />
              </label>

              <label class="cus-field">
                <span>Current Balance</span>
                <input
                  type="number"
                  [(ngModel)]="currentBalance"
                  name="currentBalance"
                  step="0.01"
                  placeholder="0.00"
                />
              </label>
            </div>

            <label class="cus-field">
              <span>Address</span>
              <textarea
                [(ngModel)]="address"
                name="address"
                rows="3"
                placeholder="Customer address..."
              ></textarea>
            </label>

            <label class="cus-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="cus-modal-actions">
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
                [label]="customer ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .cus-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .cus-modal {
        width: 100%;
        max-width: 580px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .cus-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .cus-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .cus-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .cus-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .cus-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 560px) {
        .cus-grid {
          grid-template-columns: 1fr;
        }
      }
      .cus-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .cus-field input[type='text'],
      .cus-field input[type='email'],
      .cus-field input[type='number'],
      .cus-field textarea {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
        font-family: inherit;
      }
      .cus-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .cus-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class CustomerModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);

  @Input() open = false;
  @Input() saving = false;
  @Input() customer: Customer | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveCustomerPayload>();

  readonly companyOptions = signal<SingleDropdownOption[]>([]);
  readonly leadOptions = signal<SingleDropdownOption[]>([{ id: 0, label: 'None' }]);

  companyId: number | null = null;
  leadId: number | null = null;
  name = '';
  gstNo = '';
  phone = '';
  email = '';
  address = '';
  openingBalance = 0;
  currentBalance = 0;
  isActive = true;

  get selectedCompanyItems(): SingleDropdownOption[] {
    if (!this.companyId) return [];
    const found = this.companyOptions().find((o) => o.id === this.companyId);
    return found ? [found] : [{ id: this.companyId, label: `Company #${this.companyId}` }];
  }

  get selectedLeadItems(): SingleDropdownOption[] {
    if (!this.leadId) return [this.leadOptions()[0]];
    const found = this.leadOptions().find((o) => o.id === this.leadId);
    return found ? [found] : [{ id: this.leadId, label: `Lead #${this.leadId}` }];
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

    this.api
      .get<{ data?: LeadOptionRaw[] }>('/web/leads?limit=100')
      .subscribe({
        next: (res) => {
          const list = (res?.data ?? []).map((l) => ({
            id: Number(l.id),
            label: l.leadName || `Lead #${l.id}`,
          }));
          this.leadOptions.set([{ id: 0, label: 'None' }, ...list]);
        },
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['customer']) {
      if (this.customer) {
        this.companyId = this.customer.companyId;
        this.leadId = this.customer.leadId ?? null;
        this.name = this.customer.name;
        this.gstNo = this.customer.gstNo || '';
        this.phone = this.customer.phone || '';
        this.email = this.customer.email || '';
        this.address = this.customer.address || '';
        this.openingBalance = Number(this.customer.openingBalance ?? 0);
        this.currentBalance = Number(this.customer.currentBalance ?? 0);
        this.isActive = this.customer.isActive;
      } else if (this.open) {
        this.companyId = null;
        this.leadId = null;
        this.name = '';
        this.gstNo = '';
        this.phone = '';
        this.email = '';
        this.address = '';
        this.openingBalance = 0;
        this.currentBalance = 0;
        this.isActive = true;
      }
    }
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.companyId = items[0]?.id ?? null;
  }

  onLeadChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.leadId = id > 0 ? id : null;
  }

  onSubmit(): void {
    const trimmedName = this.name.trim();
    if (!this.companyId || !trimmedName) return;

    const leadName = this.leadId
      ? (this.leadOptions().find((l) => Number(l.id) === Number(this.leadId))?.label ?? null)
      : null;

    this.save.emit({
      companyId: Number(this.companyId),
      leadId: this.leadId,
      leadName,
      name: trimmedName,
      gstNo: this.gstNo.trim(),
      phone: this.phone.trim(),
      email: this.email.trim(),
      address: this.address.trim(),
      openingBalance: Number(this.openingBalance || 0),
      currentBalance: Number(this.currentBalance || 0),
      isActive: this.isActive,
    });
  }
}
