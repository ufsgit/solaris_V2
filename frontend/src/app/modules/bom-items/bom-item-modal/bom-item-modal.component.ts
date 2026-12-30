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
import { BomItem, SaveBomItemPayload } from '../../../models/bom-item.model';
import { ApiService } from '../../../services/api.service';
import { BomHeaderService } from '../../../services/bom-header.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

interface ItemOptionRaw {
  id: number;
  name: string;
  sku?: string;
  unit?: string;
}

@Component({
  selector: 'app-bom-item-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="bi-modal-backdrop" (click)="close.emit()">
        <div class="bi-modal" (click)="$event.stopPropagation()">
          <div class="bi-modal-head">
            <h3>{{ bomItem ? 'Edit BOM Item' : 'Add BOM Item' }}</h3>
            <button type="button" class="bi-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="bi-modal-body" (ngSubmit)="onSubmit()">
            <div class="bi-grid">
              <div class="bi-field">
                <span>BOM Header *</span>
                <app-dropdown
                  [staticOptions]="bomOptions()"
                  placeholder="Select BOM header"
                  [selectedItems]="selectedBomItems"
                  (selectionChange)="onBomChange($event)"
                />
              </div>

              <div class="bi-field">
                <span>Raw Item *</span>
                <app-dropdown
                  [staticOptions]="itemOptions()"
                  placeholder="Select raw item"
                  [selectedItems]="selectedItemItems"
                  (selectionChange)="onItemChange($event)"
                />
              </div>

              <label class="bi-field">
                <span>Qty Required *</span>
                <input
                  type="number"
                  [(ngModel)]="qtyRequired"
                  name="qtyRequired"
                  min="0"
                  step="0.001"
                  placeholder="0.000"
                  required
                />
              </label>

              <label class="bi-field">
                <span>Unit *</span>
                <input
                  type="text"
                  [(ngModel)]="unit"
                  name="unit"
                  placeholder="e.g. pcs, kg"
                  maxlength="50"
                  required
                />
              </label>
            </div>

            <label class="bi-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="bi-modal-actions">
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
                [label]="bomItem ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .bi-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .bi-modal {
        width: 100%;
        max-width: 540px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .bi-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .bi-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .bi-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .bi-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .bi-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 560px) {
        .bi-grid {
          grid-template-columns: 1fr;
        }
      }
      .bi-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .bi-field input[type='text'],
      .bi-field input[type='number'] {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .bi-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .bi-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class BomItemModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);
  private readonly bomHeaderService = inject(BomHeaderService);

  private itemUnits = new Map<number, string>();

  @Input() open = false;
  @Input() saving = false;
  @Input() bomItem: BomItem | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveBomItemPayload>();

  readonly bomOptions = signal<SingleDropdownOption[]>([]);
  readonly itemOptions = signal<SingleDropdownOption[]>([]);

  bomId: number | null = null;
  rawItemId: number | null = null;
  qtyRequired = 0;
  unit = '';
  isActive = true;

  get selectedBomItems(): SingleDropdownOption[] {
    if (!this.bomId) return [];
    const found = this.bomOptions().find((o) => o.id === this.bomId);
    return found ? [found] : [{ id: this.bomId, label: `BOM #${this.bomId}` }];
  }

  get selectedItemItems(): SingleDropdownOption[] {
    if (!this.rawItemId) return [];
    const found = this.itemOptions().find((o) => o.id === this.rawItemId);
    return found ? [found] : [{ id: this.rawItemId, label: `Item #${this.rawItemId}` }];
  }

  ngOnInit(): void {
    this.bomHeaderService.getBomHeaders({ limit: 100 }).subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((b) => ({
          id: Number(b.id),
          label: `${b.bomName} (v${b.version})`,
        }));
        this.bomOptions.set(list);
      },
    });

    this.api.get<{ data?: ItemOptionRaw[] }>('/web/items?limit=100').subscribe({
      next: (res) => {
        const rows = res?.data ?? [];
        this.itemUnits.clear();
        const list = rows.map((item) => {
          if (item.unit) this.itemUnits.set(Number(item.id), item.unit);
          return {
            id: Number(item.id),
            label: item.sku ? `${item.name} (${item.sku})` : item.name,
          };
        });
        this.itemOptions.set(list);
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['bomItem']) {
      if (this.bomItem) {
        this.bomId = this.bomItem.bomId;
        this.bomName = this.bomItem.bomName || '';
        this.rawItemId = this.bomItem.rawItemId;
        this.rawItemName = this.bomItem.rawItemName || '';
        this.qtyRequired = Number(this.bomItem.qtyRequired ?? 0);
        this.unit = this.bomItem.unit || '';
        this.isActive = this.bomItem.isActive;
      } else if (this.open) {
        this.bomId = null;
        this.bomName = '';
        this.rawItemId = null;
        this.rawItemName = '';
        this.qtyRequired = 0;
        this.unit = '';
        this.isActive = true;
      }
    }
  }

  bomName = '';
  rawItemName = '';

  onBomChange(items: SingleDropdownOption[]): void {
    this.bomId = items[0]?.id ?? null;
    this.bomName = items[0]?.label ?? '';
  }

  onItemChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? null;
    this.rawItemId = id;
    this.rawItemName = items[0]?.label ?? '';
    if (id && !this.unit.trim()) {
      const defaultUnit = this.itemUnits.get(id);
      if (defaultUnit) this.unit = defaultUnit;
    }
  }

  onSubmit(): void {
    const trimmedUnit = this.unit.trim();
    if (!this.bomId || !this.rawItemId || !trimmedUnit) return;

    this.save.emit({
      bomId: Number(this.bomId),
      bomName: this.bomName || undefined,
      rawItemId: Number(this.rawItemId),
      rawItemName: this.rawItemName || undefined,
      qtyRequired: Number(this.qtyRequired || 0),
      unit: trimmedUnit,
      isActive: this.isActive,
    });
  }
}
