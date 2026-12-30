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
  SaveStockTransferPayload,
  StockTransfer,
  StockTransferStatus,
} from '../../../models/stock-transfer.model';
import { WarehouseService } from '../../../services/warehouse.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

@Component({
  selector: 'app-stock-transfer-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="st-modal-backdrop" (click)="close.emit()">
        <div class="st-modal" (click)="$event.stopPropagation()">
          <div class="st-modal-head">
            <h3>{{ stockTransfer ? 'Edit Stock Transfer' : 'Add Stock Transfer' }}</h3>
            <button type="button" class="st-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="st-modal-body" (ngSubmit)="onSubmit()">
            <div class="st-grid">
              <label class="st-field">
                <span>Transfer No *</span>
                <input
                  type="text"
                  [(ngModel)]="transferNo"
                  name="transferNo"
                  placeholder="e.g. TRF-2026-001"
                  maxlength="50"
                  required
                />
              </label>

              <div class="st-field">
                <span>Status</span>
                <app-dropdown
                  [staticOptions]="statusOptions"
                  placeholder="Select status"
                  [selectedItems]="selectedStatusItems"
                  (selectionChange)="onStatusChange($event)"
                />
              </div>

              <div class="st-field">
                <span>From Warehouse *</span>
                <app-dropdown
                  [staticOptions]="warehouseOptions()"
                  placeholder="Select source warehouse"
                  [selectedItems]="selectedFromWarehouseItems"
                  (selectionChange)="onFromWarehouseChange($event)"
                />
              </div>

              <div class="st-field">
                <span>To Warehouse *</span>
                <app-dropdown
                  [staticOptions]="warehouseOptions()"
                  placeholder="Select destination warehouse"
                  [selectedItems]="selectedToWarehouseItems"
                  (selectionChange)="onToWarehouseChange($event)"
                />
              </div>
            </div>

            <label class="st-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="st-modal-actions">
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
                [label]="stockTransfer ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .st-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .st-modal {
        width: 100%;
        max-width: 540px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .st-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .st-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .st-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .st-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .st-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 560px) {
        .st-grid {
          grid-template-columns: 1fr;
        }
      }
      .st-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .st-field input[type='text'] {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .st-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .st-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class StockTransferModalComponent implements OnInit, OnChanges {
  private readonly warehouseService = inject(WarehouseService);

  @Input() open = false;
  @Input() saving = false;
  @Input() stockTransfer: StockTransfer | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveStockTransferPayload>();

  readonly warehouseOptions = signal<SingleDropdownOption[]>([]);
  readonly statusOptions: SingleDropdownOption[] = [
    { id: 1, label: 'requested' },
    { id: 2, label: 'dispatched' },
    { id: 3, label: 'received' },
  ];

  transferNo = '';
  fromWarehouseId: number | null = null;
  toWarehouseId: number | null = null;
  status: StockTransferStatus = 'requested';
  isActive = true;

  get selectedStatusItems(): SingleDropdownOption[] {
    return this.statusOptions.filter((s) => s.label === this.status);
  }

  get selectedFromWarehouseItems(): SingleDropdownOption[] {
    if (!this.fromWarehouseId) return [];
    const found = this.warehouseOptions().find((o) => o.id === this.fromWarehouseId);
    return found
      ? [found]
      : [{ id: this.fromWarehouseId, label: `Warehouse #${this.fromWarehouseId}` }];
  }

  get selectedToWarehouseItems(): SingleDropdownOption[] {
    if (!this.toWarehouseId) return [];
    const found = this.warehouseOptions().find((o) => o.id === this.toWarehouseId);
    return found
      ? [found]
      : [{ id: this.toWarehouseId, label: `Warehouse #${this.toWarehouseId}` }];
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
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['stockTransfer']) {
      if (this.stockTransfer) {
        this.transferNo = this.stockTransfer.transferNo;
        this.fromWarehouseId = this.stockTransfer.fromWarehouseId;
        this.toWarehouseId = this.stockTransfer.toWarehouseId;
        this.status = this.stockTransfer.status || 'requested';
        this.isActive = this.stockTransfer.isActive;
      } else if (this.open) {
        this.transferNo = '';
        this.fromWarehouseId = null;
        this.toWarehouseId = null;
        this.status = 'requested';
        this.isActive = true;
      }
    }
  }

  onStatusChange(items: SingleDropdownOption[]): void {
    this.status = (items[0]?.label as StockTransferStatus) || 'requested';
  }

  onFromWarehouseChange(items: SingleDropdownOption[]): void {
    this.fromWarehouseId = items[0]?.id ?? null;
  }

  onToWarehouseChange(items: SingleDropdownOption[]): void {
    this.toWarehouseId = items[0]?.id ?? null;
  }

  onSubmit(): void {
    const trimmedNo = this.transferNo.trim();
    if (!trimmedNo || !this.fromWarehouseId || !this.toWarehouseId) return;

    const fromWarehouseName =
      this.warehouseOptions().find((w) => Number(w.id) === Number(this.fromWarehouseId))?.label ?? null;
    const toWarehouseName =
      this.warehouseOptions().find((w) => Number(w.id) === Number(this.toWarehouseId))?.label ?? null;

    this.save.emit({
      transferNo: trimmedNo,
      fromWarehouseId: Number(this.fromWarehouseId),
      fromWarehouseName,
      toWarehouseId: Number(this.toWarehouseId),
      toWarehouseName,
      status: this.status,
      isActive: this.isActive,
    });
  }
}
