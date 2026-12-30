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
import { SaveWarehousePayload, Warehouse } from '../../../models/warehouse.model';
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
  selector: 'app-warehouse-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="wh-modal-backdrop" (click)="close.emit()">
        <div class="wh-modal" (click)="$event.stopPropagation()">
          <div class="wh-modal-head">
            <h3>{{ warehouse ? 'Edit Warehouse' : 'Add Warehouse' }}</h3>
            <button type="button" class="wh-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="wh-modal-body" (ngSubmit)="onSubmit()">
            <div class="wh-field">
              <span>Company *</span>
              <app-dropdown
                [staticOptions]="companyOptions()"
                placeholder="Select company"
                [selectedItems]="selectedCompanyItems"
                (selectionChange)="onCompanyChange($event)"
              />
            </div>

            <div class="wh-grid">
              <label class="wh-field">
                <span>Warehouse Name *</span>
                <input
                  type="text"
                  [(ngModel)]="name"
                  name="name"
                  placeholder="e.g. Main Warehouse"
                  maxlength="255"
                  required
                />
              </label>

              <label class="wh-field">
                <span>Code *</span>
                <input
                  type="text"
                  [(ngModel)]="code"
                  name="code"
                  placeholder="e.g. WH-001"
                  maxlength="50"
                  required
                />
              </label>
            </div>

            <label class="wh-field">
              <span>Address</span>
              <textarea
                [(ngModel)]="address"
                name="address"
                rows="3"
                placeholder="Warehouse address..."
              ></textarea>
            </label>

            <label class="wh-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="wh-modal-actions">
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
                [label]="warehouse ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .wh-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .wh-modal {
        width: 100%;
        max-width: 520px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .wh-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .wh-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .wh-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .wh-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .wh-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 560px) {
        .wh-grid {
          grid-template-columns: 1fr;
        }
      }
      .wh-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .wh-field input[type='text'],
      .wh-field textarea {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
        font-family: inherit;
      }
      .wh-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .wh-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class WarehouseModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);

  @Input() open = false;
  @Input() saving = false;
  @Input() warehouse: Warehouse | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveWarehousePayload>();

  readonly companyOptions = signal<SingleDropdownOption[]>([]);

  companyId: number | null = null;
  name = '';
  code = '';
  address = '';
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
    if (changes['open'] || changes['warehouse']) {
      if (this.warehouse) {
        this.companyId = this.warehouse.companyId;
        this.name = this.warehouse.name;
        this.code = this.warehouse.code;
        this.address = this.warehouse.address || '';
        this.isActive = this.warehouse.isActive;
      } else if (this.open) {
        this.companyId = null;
        this.name = '';
        this.code = '';
        this.address = '';
        this.isActive = true;
      }
    }
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.companyId = items[0]?.id ?? null;
  }

  onSubmit(): void {
    const trimmedName = this.name.trim();
    const trimmedCode = this.code.trim();
    if (!this.companyId || !trimmedName || !trimmedCode) return;

    const companyName =
      this.companyOptions().find((c) => Number(c.id) === Number(this.companyId))?.label ?? null;

    this.save.emit({
      companyId: Number(this.companyId),
      companyName,
      name: trimmedName,
      code: trimmedCode,
      address: this.address.trim(),
      isActive: this.isActive,
    });
  }
}
