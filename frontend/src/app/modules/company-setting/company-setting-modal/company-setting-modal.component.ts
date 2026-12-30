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
import { CompanySetting, SaveCompanySettingPayload } from '../../../models/company-setting.model';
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
  selector: 'app-company-setting-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="cs-modal-backdrop" (click)="close.emit()">
        <div class="cs-modal" (click)="$event.stopPropagation()">
          <div class="cs-modal-head">
            <h3>{{ companySetting ? 'Edit Company Setting' : 'Add Company Setting' }}</h3>
            <button type="button" class="cs-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="cs-modal-body" (ngSubmit)="onSubmit()">
            <div class="cs-field">
              <span>Company *</span>
              <app-dropdown
                [staticOptions]="companyOptions()"
                placeholder="Select company"
                [selectedItems]="selectedCompanyItems"
                (selectionChange)="onCompanyChange($event)"
              />
            </div>

            <div class="cs-grid">
              <label class="cs-field">
                <span>GST Number</span>
                <input
                  type="text"
                  [(ngModel)]="gstNumber"
                  name="gstNumber"
                  placeholder="e.g. 27ABCDE1234F1Z5"
                  maxlength="50"
                />
              </label>

              <label class="cs-field">
                <span>State Code</span>
                <input
                  type="text"
                  [(ngModel)]="stateCode"
                  name="stateCode"
                  placeholder="e.g. 27"
                  maxlength="20"
                />
              </label>

              <div class="cs-field">
                <span>FY Start Month</span>
                <app-dropdown
                  [staticOptions]="monthOptions"
                  placeholder="Select start month"
                  [selectedItems]="selectedFyStartItems"
                  (selectionChange)="onFyStartChange($event)"
                />
              </div>

              <div class="cs-field">
                <span>FY End Month</span>
                <app-dropdown
                  [staticOptions]="monthOptions"
                  placeholder="Select end month"
                  [selectedItems]="selectedFyEndItems"
                  (selectionChange)="onFyEndChange($event)"
                />
              </div>

              <label class="cs-field">
                <span>Currency</span>
                <input
                  type="text"
                  [(ngModel)]="currency"
                  name="currency"
                  placeholder="e.g. INR"
                  maxlength="10"
                />
              </label>

              <label class="cs-field">
                <span>Logo URL</span>
                <input
                  type="text"
                  [(ngModel)]="logoUrl"
                  name="logoUrl"
                  placeholder="https://..."
                  maxlength="500"
                />
              </label>
            </div>

            <label class="cs-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="cs-modal-actions">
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
                [label]="companySetting ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .cs-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .cs-modal {
        width: 100%;
        max-width: 560px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .cs-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .cs-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .cs-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .cs-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .cs-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 560px) {
        .cs-grid {
          grid-template-columns: 1fr;
        }
      }
      .cs-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .cs-field input[type='text'] {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .cs-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .cs-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class CompanySettingModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);

  @Input() open = false;
  @Input() saving = false;
  @Input() companySetting: CompanySetting | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveCompanySettingPayload>();

  readonly companyOptions = signal<SingleDropdownOption[]>([]);
  readonly monthOptions: SingleDropdownOption[] = [
    { id: 1, label: 'January (1)' },
    { id: 2, label: 'February (2)' },
    { id: 3, label: 'March (3)' },
    { id: 4, label: 'April (4)' },
    { id: 5, label: 'May (5)' },
    { id: 6, label: 'June (6)' },
    { id: 7, label: 'July (7)' },
    { id: 8, label: 'August (8)' },
    { id: 9, label: 'September (9)' },
    { id: 10, label: 'October (10)' },
    { id: 11, label: 'November (11)' },
    { id: 12, label: 'December (12)' },
  ];

  companyId: number | null = null;
  gstNumber = '';
  stateCode = '';
  fyStartMonth: number | null = null;
  fyEndMonth: number | null = null;
  currency = '';
  logoUrl = '';
  isActive = true;

  get selectedCompanyItems(): SingleDropdownOption[] {
    if (!this.companyId) return [];
    const found = this.companyOptions().find((o) => o.id === this.companyId);
    return found ? [found] : [{ id: this.companyId, label: `Company #${this.companyId}` }];
  }

  get selectedFyStartItems(): SingleDropdownOption[] {
    return this.fyStartMonth
      ? this.monthOptions.filter((m) => m.id === this.fyStartMonth)
      : [];
  }

  get selectedFyEndItems(): SingleDropdownOption[] {
    return this.fyEndMonth
      ? this.monthOptions.filter((m) => m.id === this.fyEndMonth)
      : [];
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
    if (changes['open'] || changes['companySetting']) {
      if (this.companySetting) {
        this.companyId = this.companySetting.companyId;
        this.gstNumber = this.companySetting.gstNumber || '';
        this.stateCode = this.companySetting.stateCode || '';
        this.fyStartMonth = this.companySetting.fyStartMonth ?? null;
        this.fyEndMonth = this.companySetting.fyEndMonth ?? null;
        this.currency = this.companySetting.currency || '';
        this.logoUrl = this.companySetting.logoUrl || '';
        this.isActive = this.companySetting.isActive;
      } else if (this.open) {
        this.companyId = null;
        this.gstNumber = '';
        this.stateCode = '';
        this.fyStartMonth = null;
        this.fyEndMonth = null;
        this.currency = '';
        this.logoUrl = '';
        this.isActive = true;
      }
    }
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.companyId = items[0]?.id ?? null;
  }

  onFyStartChange(items: SingleDropdownOption[]): void {
    this.fyStartMonth = items[0]?.id ?? null;
  }

  onFyEndChange(items: SingleDropdownOption[]): void {
    this.fyEndMonth = items[0]?.id ?? null;
  }

  onSubmit(): void {
    if (!this.companyId) return;

    this.save.emit({
      companyId: Number(this.companyId),
      gstNumber: this.gstNumber.trim(),
      stateCode: this.stateCode.trim(),
      fyStartMonth: this.fyStartMonth,
      fyEndMonth: this.fyEndMonth,
      currency: this.currency.trim(),
      logoUrl: this.logoUrl.trim(),
      isActive: this.isActive,
    });
  }
}
