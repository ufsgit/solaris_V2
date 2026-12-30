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
import { SaveSupplierPayload, Supplier } from '../../../models/supplier.model';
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

@Component({
  selector: 'app-supplier-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="sup-modal-backdrop" (click)="close.emit()">
        <div class="sup-modal" (click)="$event.stopPropagation()">
          <div class="sup-modal-head">
            <h3>{{ supplier ? 'Edit Supplier' : 'Add Supplier' }}</h3>
            <button type="button" class="sup-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="sup-modal-body" (ngSubmit)="onSubmit()">
            <div class="sup-grid">
              <div class="sup-field">
                <span>Company *</span>
                <app-dropdown
                  [staticOptions]="companyOptions()"
                  placeholder="Select company"
                  [selectedItems]="selectedCompanyItems"
                  (selectionChange)="onCompanyChange($event)"
                />
              </div>

              <label class="sup-field">
                <span>Supplier Name *</span>
                <input
                  type="text"
                  [(ngModel)]="name"
                  name="name"
                  placeholder="Enter supplier name"
                  maxlength="255"
                  required
                />
              </label>

              <label class="sup-field">
                <span>GST No</span>
                <input
                  type="text"
                  [(ngModel)]="gstNo"
                  name="gstNo"
                  placeholder="e.g. 27ABCDE1234F1Z5"
                  maxlength="50"
                />
              </label>

              <label class="sup-field">
                <span>Phone</span>
                <input
                  type="text"
                  [(ngModel)]="phone"
                  name="phone"
                  placeholder="Phone number"
                  maxlength="20"
                />
              </label>

              <label class="sup-field sup-full">
                <span>Email</span>
                <input
                  type="email"
                  [(ngModel)]="email"
                  name="email"
                  placeholder="supplier@example.com"
                  maxlength="255"
                />
              </label>

              <label class="sup-field">
                <span>Opening Balance</span>
                <input
                  type="number"
                  [(ngModel)]="openingBalance"
                  name="openingBalance"
                  step="0.01"
                  placeholder="0.00"
                />
              </label>

              <label class="sup-field">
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

            <label class="sup-field">
              <span>Address</span>
              <textarea
                [(ngModel)]="address"
                name="address"
                rows="3"
                placeholder="Supplier address..."
              ></textarea>
            </label>

            <label class="sup-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="sup-modal-actions">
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
                [label]="supplier ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .sup-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .sup-modal {
        width: 100%;
        max-width: 580px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .sup-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .sup-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .sup-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .sup-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .sup-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      .sup-full {
        grid-column: 1 / -1;
      }
      @media (max-width: 560px) {
        .sup-grid {
          grid-template-columns: 1fr;
        }
      }
      .sup-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .sup-field input[type='text'],
      .sup-field input[type='email'],
      .sup-field input[type='number'],
      .sup-field textarea {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
        font-family: inherit;
      }
      .sup-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .sup-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class SupplierModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);

  @Input() open = false;
  @Input() saving = false;
  @Input() supplier: Supplier | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveSupplierPayload>();

  readonly companyOptions = signal<SingleDropdownOption[]>([]);

  companyId: number | null = null;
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
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['supplier']) {
      if (this.supplier) {
        this.companyId = this.supplier.companyId;
        this.name = this.supplier.name;
        this.gstNo = this.supplier.gstNo || '';
        this.phone = this.supplier.phone || '';
        this.email = this.supplier.email || '';
        this.address = this.supplier.address || '';
        this.openingBalance = Number(this.supplier.openingBalance ?? 0);
        this.currentBalance = Number(this.supplier.currentBalance ?? 0);
        this.isActive = this.supplier.isActive;
      } else if (this.open) {
        this.companyId = null;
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

  onSubmit(): void {
    const trimmedName = this.name.trim();
    if (!this.companyId || !trimmedName) return;

    const companyName =
      this.companyOptions().find((c) => Number(c.id) === Number(this.companyId))?.label ?? null;

    this.save.emit({
      companyId: Number(this.companyId),
      companyName,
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
