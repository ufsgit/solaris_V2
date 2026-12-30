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
import { BomHeader, SaveBomHeaderPayload } from '../../../models/bom-header.model';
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

interface ItemOptionRaw {
  id: number;
  name: string;
  sku?: string;
}

@Component({
  selector: 'app-bom-header-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="bh-modal-backdrop" (click)="close.emit()">
        <div class="bh-modal" (click)="$event.stopPropagation()">
          <div class="bh-modal-head">
            <h3>{{ bomHeader ? 'Edit BOM Header' : 'Add BOM Header' }}</h3>
            <button type="button" class="bh-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="bh-modal-body" (ngSubmit)="onSubmit()">
            <div class="bh-grid">
              <div class="bh-field">
                <span>Company *</span>
                <app-dropdown
                  [staticOptions]="companyOptions()"
                  placeholder="Select company"
                  [selectedItems]="selectedCompanyItems"
                  (selectionChange)="onCompanyChange($event)"
                />
              </div>

              <div class="bh-field">
                <span>Finished Item *</span>
                <app-dropdown
                  [staticOptions]="itemOptions()"
                  placeholder="Select finished item"
                  [selectedItems]="selectedItemItems"
                  (selectionChange)="onItemChange($event)"
                />
              </div>

              <label class="bh-field">
                <span>BOM Name *</span>
                <input
                  type="text"
                  [(ngModel)]="bomName"
                  name="bomName"
                  placeholder="Enter BOM name"
                  maxlength="255"
                  required
                />
              </label>

              <label class="bh-field">
                <span>Version *</span>
                <input
                  type="text"
                  [(ngModel)]="version"
                  name="version"
                  placeholder="1.0"
                  maxlength="50"
                  required
                />
              </label>
            </div>

            <label class="bh-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="bh-modal-actions">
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
                [label]="bomHeader ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .bh-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .bh-modal {
        width: 100%;
        max-width: 540px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .bh-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .bh-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .bh-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .bh-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .bh-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 560px) {
        .bh-grid {
          grid-template-columns: 1fr;
        }
      }
      .bh-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .bh-field input[type='text'] {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .bh-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .bh-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class BomHeaderModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);

  @Input() open = false;
  @Input() saving = false;
  @Input() bomHeader: BomHeader | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveBomHeaderPayload>();

  readonly companyOptions = signal<SingleDropdownOption[]>([]);
  readonly itemOptions = signal<SingleDropdownOption[]>([]);

  companyId: number | null = null;
  finishedItemId: number | null = null;
  bomName = '';
  version = '1.0';
  isActive = true;

  get selectedCompanyItems(): SingleDropdownOption[] {
    if (!this.companyId) return [];
    const found = this.companyOptions().find((o) => o.id === this.companyId);
    return found ? [found] : [{ id: this.companyId, label: `Company #${this.companyId}` }];
  }

  get selectedItemItems(): SingleDropdownOption[] {
    if (!this.finishedItemId) return [];
    const found = this.itemOptions().find((o) => o.id === this.finishedItemId);
    return found
      ? [found]
      : [{ id: this.finishedItemId, label: `Item #${this.finishedItemId}` }];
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

    this.api.get<{ data?: ItemOptionRaw[] }>('/web/items?limit=100').subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((item) => ({
          id: Number(item.id),
          label: item.sku ? `${item.name} (${item.sku})` : item.name,
        }));
        this.itemOptions.set(list);
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['bomHeader']) {
      if (this.bomHeader) {
        this.companyId = this.bomHeader.companyId;
        this.finishedItemId = this.bomHeader.finishedItemId;
        this.finishedItemName = this.bomHeader.finishedItemName || '';
        this.bomName = this.bomHeader.bomName;
        this.version = this.bomHeader.version || '1.0';
        this.isActive = this.bomHeader.isActive;
      } else if (this.open) {
        this.companyId = null;
        this.finishedItemId = null;
        this.finishedItemName = '';
        this.bomName = '';
        this.version = '1.0';
        this.isActive = true;
      }
    }
  }

  finishedItemName = '';

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.companyId = items[0]?.id ?? null;
  }

  onItemChange(items: SingleDropdownOption[]): void {
    this.finishedItemId = items[0]?.id ?? null;
    this.finishedItemName = items[0]?.label ?? '';
  }

  onSubmit(): void {
    const trimmedName = this.bomName.trim();
    const trimmedVersion = this.version.trim() || '1.0';
    if (!this.companyId || !this.finishedItemId || !trimmedName) return;

    this.save.emit({
      companyId: Number(this.companyId),
      finishedItemId: Number(this.finishedItemId),
      finishedItemName: this.finishedItemName || undefined,
      bomName: trimmedName,
      version: trimmedVersion,
      isActive: this.isActive,
    });
  }
}
