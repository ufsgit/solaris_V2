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
import { SaveWarehouseStockPayload, WarehouseStock } from '../../../models/warehouse-stock.model';
import { ApiService } from '../../../services/api.service';
import { WarehouseService } from '../../../services/warehouse.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

interface ItemOptionRaw {
  id: number;
  name: string;
  sku?: string;
}

@Component({
  selector: 'app-warehouse-stock-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="ws-modal-backdrop" (click)="close.emit()">
        <div class="ws-modal" (click)="$event.stopPropagation()">
          <div class="ws-modal-head">
            <h3>{{ warehouseStock ? 'Edit Warehouse Stock' : 'Add Warehouse Stock' }}</h3>
            <button type="button" class="ws-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="ws-modal-body" (ngSubmit)="onSubmit()">
            <div class="ws-grid">
              <div class="ws-field">
                <span>Warehouse *</span>
                <app-dropdown
                  [staticOptions]="warehouseOptions()"
                  placeholder="Select warehouse"
                  [selectedItems]="selectedWarehouseItems"
                  (selectionChange)="onWarehouseChange($event)"
                />
              </div>

              <div class="ws-field">
                <span>Item *</span>
                <app-dropdown
                  [staticOptions]="itemOptions()"
                  placeholder="Select item"
                  [selectedItems]="selectedItemItems"
                  (selectionChange)="onItemChange($event)"
                />
              </div>

              <label class="ws-field">
                <span>Qty On Hand</span>
                <input
                  type="number"
                  [(ngModel)]="qtyOnHand"
                  name="qtyOnHand"
                  min="0"
                  step="0.001"
                  placeholder="0.000"
                />
              </label>

              <label class="ws-field">
                <span>Qty Reserved</span>
                <input
                  type="number"
                  [(ngModel)]="qtyReserved"
                  name="qtyReserved"
                  min="0"
                  step="0.001"
                  placeholder="0.000"
                />
              </label>

              <label class="ws-field ws-full">
                <span>Reorder Level</span>
                <input
                  type="number"
                  [(ngModel)]="reorderLevel"
                  name="reorderLevel"
                  min="0"
                  step="0.001"
                  placeholder="0.000"
                />
              </label>
            </div>

            <label class="ws-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="ws-modal-actions">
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
                [label]="warehouseStock ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .ws-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .ws-modal {
        width: 100%;
        max-width: 540px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .ws-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .ws-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .ws-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .ws-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .ws-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      .ws-full {
        grid-column: 1 / -1;
      }
      @media (max-width: 560px) {
        .ws-grid {
          grid-template-columns: 1fr;
        }
      }
      .ws-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .ws-field input[type='number'] {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .ws-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .ws-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class WarehouseStockModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);
  private readonly warehouseService = inject(WarehouseService);

  @Input() open = false;
  @Input() saving = false;
  @Input() warehouseStock: WarehouseStock | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveWarehouseStockPayload>();

  readonly warehouseOptions = signal<SingleDropdownOption[]>([]);
  readonly itemOptions = signal<SingleDropdownOption[]>([]);

  warehouseId: number | null = null;
  itemId: number | null = null;
  qtyOnHand = 0;
  qtyReserved = 0;
  reorderLevel = 0;
  isActive = true;

  get selectedWarehouseItems(): SingleDropdownOption[] {
    if (!this.warehouseId) return [];
    const found = this.warehouseOptions().find((o) => o.id === this.warehouseId);
    return found ? [found] : [{ id: this.warehouseId, label: `Warehouse #${this.warehouseId}` }];
  }

  get selectedItemItems(): SingleDropdownOption[] {
    if (!this.itemId) return [];
    const found = this.itemOptions().find((o) => o.id === this.itemId);
    return found ? [found] : [{ id: this.itemId, label: `Item #${this.itemId}` }];
  }

  ngOnInit(): void {
    this.warehouseService.getWarehouses({ limit: 100 }).subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((w) => ({
          id: Number(w.id),
          label: w.code ? `${w.name} (${w.code})` : w.name,
        }));
        this.warehouseOptions.set(list);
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
    if (changes['open'] || changes['warehouseStock']) {
      if (this.warehouseStock) {
        this.warehouseId = this.warehouseStock.warehouseId;
        this.itemId = this.warehouseStock.itemId;
        this.qtyOnHand = Number(this.warehouseStock.qtyOnHand ?? 0);
        this.qtyReserved = Number(this.warehouseStock.qtyReserved ?? 0);
        this.reorderLevel = Number(this.warehouseStock.reorderLevel ?? 0);
        this.isActive = this.warehouseStock.isActive;
      } else if (this.open) {
        this.warehouseId = null;
        this.itemId = null;
        this.qtyOnHand = 0;
        this.qtyReserved = 0;
        this.reorderLevel = 0;
        this.isActive = true;
      }
    }
  }

  onWarehouseChange(items: SingleDropdownOption[]): void {
    this.warehouseId = items[0]?.id ?? null;
  }

  onItemChange(items: SingleDropdownOption[]): void {
    this.itemId = items[0]?.id ?? null;
  }

  onSubmit(): void {
    if (!this.warehouseId || !this.itemId) return;

    const warehouseName =
      this.warehouseOptions().find((w) => Number(w.id) === Number(this.warehouseId))?.label ?? null;
    const itemName =
      this.itemOptions().find((i) => Number(i.id) === Number(this.itemId))?.label ?? null;

    this.save.emit({
      warehouseId: Number(this.warehouseId),
      warehouseName,
      itemId: Number(this.itemId),
      itemName,
      qtyOnHand: Number(this.qtyOnHand || 0),
      qtyReserved: Number(this.qtyReserved || 0),
      reorderLevel: Number(this.reorderLevel || 0),
      isActive: this.isActive,
    });
  }
}
