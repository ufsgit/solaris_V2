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
  SaveSolarBundleItemPayload,
  SolarBundleItem,
} from '../../../models/solar-bundle-item.model';
import { ApiService } from '../../../services/api.service';
import { SolarPlantBundleService } from '../../../services/solar-plant-bundle.service';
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
  selector: 'app-solar-bundle-item-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="sbi-modal-backdrop" (click)="close.emit()">
        <div class="sbi-modal" (click)="$event.stopPropagation()">
          <div class="sbi-modal-head">
            <h3>{{ bundleItem ? 'Edit Solar Bundle Item' : 'Add Solar Bundle Item' }}</h3>
            <button type="button" class="sbi-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="sbi-modal-body" (ngSubmit)="onSubmit()">
            <div class="sbi-grid">
              <div class="sbi-field">
                <span>Solar Plant Bundle *</span>
                <app-dropdown
                  [staticOptions]="bundleOptions()"
                  placeholder="Select bundle"
                  [selectedItems]="selectedBundleItems"
                  (selectionChange)="onBundleChange($event)"
                />
              </div>

              <div class="sbi-field">
                <span>Item *</span>
                <app-dropdown
                  [staticOptions]="itemOptions()"
                  placeholder="Select item"
                  [selectedItems]="selectedItemItems"
                  (selectionChange)="onItemChange($event)"
                />
              </div>

              <label class="sbi-field sbi-full">
                <span>Quantity *</span>
                <input
                  type="number"
                  [(ngModel)]="qty"
                  name="qty"
                  min="0"
                  step="0.001"
                  placeholder="0.000"
                  required
                />
              </label>
            </div>

            <label class="sbi-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="sbi-modal-actions">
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
                [label]="bundleItem ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .sbi-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .sbi-modal {
        width: 100%;
        max-width: 520px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .sbi-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .sbi-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .sbi-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .sbi-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .sbi-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      .sbi-full {
        grid-column: 1 / -1;
      }
      @media (max-width: 560px) {
        .sbi-grid {
          grid-template-columns: 1fr;
        }
      }
      .sbi-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .sbi-field input[type='number'] {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .sbi-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .sbi-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class SolarBundleItemModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);
  private readonly bundlesService = inject(SolarPlantBundleService);

  @Input() open = false;
  @Input() saving = false;
  @Input() bundleItem: SolarBundleItem | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveSolarBundleItemPayload>();

  readonly bundleOptions = signal<SingleDropdownOption[]>([]);
  readonly itemOptions = signal<SingleDropdownOption[]>([]);

  bundleId: number | null = null;
  itemId: number | null = null;
  qty = 0;
  isActive = true;

  get selectedBundleItems(): SingleDropdownOption[] {
    if (!this.bundleId) return [];
    const found = this.bundleOptions().find((o) => o.id === this.bundleId);
    return found ? [found] : [{ id: this.bundleId, label: `Bundle #${this.bundleId}` }];
  }

  get selectedItemItems(): SingleDropdownOption[] {
    if (!this.itemId) return [];
    const found = this.itemOptions().find((o) => o.id === this.itemId);
    return found ? [found] : [{ id: this.itemId, label: `Item #${this.itemId}` }];
  }

  ngOnInit(): void {
    this.bundlesService.getBundles({ limit: 100 }).subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((b) => ({
          id: Number(b.id),
          label: `${b.bundleName} (${b.capacityKw} kW)`,
        }));
        this.bundleOptions.set(list);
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
    if (changes['open'] || changes['bundleItem']) {
      if (this.bundleItem) {
        this.bundleId = this.bundleItem.bundleId;
        this.itemId = this.bundleItem.itemId;
        this.qty = Number(this.bundleItem.qty ?? 0);
        this.isActive = this.bundleItem.isActive;
      } else if (this.open) {
        this.bundleId = null;
        this.itemId = null;
        this.qty = 0;
        this.isActive = true;
      }
    }
  }

  onBundleChange(items: SingleDropdownOption[]): void {
    this.bundleId = items[0]?.id ?? null;
  }

  onItemChange(items: SingleDropdownOption[]): void {
    this.itemId = items[0]?.id ?? null;
  }

  onSubmit(): void {
    if (!this.bundleId || !this.itemId) return;

    const bundleName =
      this.bundleOptions().find((b) => Number(b.id) === Number(this.bundleId))?.label ?? null;
    const itemName =
      this.itemOptions().find((i) => Number(i.id) === Number(this.itemId))?.label ?? null;

    this.save.emit({
      bundleId: Number(this.bundleId),
      bundleName,
      itemId: Number(this.itemId),
      itemName,
      qty: Number(this.qty || 0),
      isActive: this.isActive,
    });
  }
}
