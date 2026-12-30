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
  ProductionOrder,
  SaveProductionOrderPayload,
} from '../../../models/production-order.model';
import { ApiService } from '../../../services/api.service';
import { BomHeaderService } from '../../../services/bom-header.service';
import { WarehouseService } from '../../../services/warehouse.service';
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
  selector: 'app-production-order-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="pro-modal-backdrop" (click)="close.emit()">
        <div class="pro-modal" (click)="$event.stopPropagation()">
          <div class="pro-modal-head">
            <h3>{{ productionOrder ? 'Edit Production Order' : 'Add Production Order' }}</h3>
            <button type="button" class="pro-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="pro-modal-body" (ngSubmit)="onSubmit()">
            <div class="pro-grid">
              <label class="pro-field">
                <span>Order No *</span>
                <input
                  type="text"
                  [(ngModel)]="orderNo"
                  name="orderNo"
                  placeholder="e.g. PROD-2026-001"
                  maxlength="50"
                  required
                />
              </label>

              <div class="pro-field">
                <span>Status</span>
                <app-dropdown
                  [staticOptions]="statusOptions"
                  placeholder="Select status"
                  [selectedItems]="selectedStatusItems"
                  (selectionChange)="onStatusChange($event)"
                />
              </div>

              <div class="pro-field">
                <span>Company *</span>
                <app-dropdown
                  [staticOptions]="companyOptions()"
                  placeholder="Select company"
                  [selectedItems]="selectedCompanyItems"
                  (selectionChange)="onCompanyChange($event)"
                />
              </div>

              <div class="pro-field">
                <span>Warehouse *</span>
                <app-dropdown
                  [staticOptions]="warehouseOptions()"
                  placeholder="Select warehouse"
                  [selectedItems]="selectedWarehouseItems"
                  (selectionChange)="onWarehouseChange($event)"
                />
              </div>

              <div class="pro-field pro-full">
                <span>BOM Header *</span>
                <app-dropdown
                  [staticOptions]="bomOptions()"
                  placeholder="Select BOM header"
                  [selectedItems]="selectedBomItems"
                  (selectionChange)="onBomChange($event)"
                />
              </div>

              <label class="pro-field">
                <span>Qty Planned</span>
                <input
                  type="number"
                  [(ngModel)]="qtyPlanned"
                  name="qtyPlanned"
                  min="0"
                  step="0.001"
                  placeholder="0.000"
                />
              </label>

              <label class="pro-field">
                <span>Qty Produced</span>
                <input
                  type="number"
                  [(ngModel)]="qtyProduced"
                  name="qtyProduced"
                  min="0"
                  step="0.001"
                  placeholder="0.000"
                />
              </label>

              <label class="pro-field pro-full">
                <span>Production Cost</span>
                <input
                  type="number"
                  [(ngModel)]="productionCost"
                  name="productionCost"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                />
              </label>
            </div>

            <label class="pro-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="pro-modal-actions">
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
                [label]="productionOrder ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .pro-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .pro-modal {
        width: 100%;
        max-width: 580px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .pro-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .pro-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .pro-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .pro-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .pro-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      .pro-full {
        grid-column: 1 / -1;
      }
      @media (max-width: 560px) {
        .pro-grid {
          grid-template-columns: 1fr;
        }
      }
      .pro-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .pro-field input[type='text'],
      .pro-field input[type='number'] {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .pro-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .pro-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class ProductionOrderModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);
  private readonly warehouseService = inject(WarehouseService);
  private readonly bomHeaderService = inject(BomHeaderService);

  @Input() open = false;
  @Input() saving = false;
  @Input() productionOrder: ProductionOrder | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveProductionOrderPayload>();

  readonly companyOptions = signal<SingleDropdownOption[]>([]);
  readonly warehouseOptions = signal<SingleDropdownOption[]>([]);
  readonly bomOptions = signal<SingleDropdownOption[]>([]);
  readonly statusOptions: SingleDropdownOption[] = [
    { id: 1, label: 'DRAFT' },
    { id: 2, label: 'PLANNED' },
    { id: 3, label: 'IN_PROGRESS' },
    { id: 4, label: 'COMPLETED' },
    { id: 5, label: 'CANCELLED' },
  ];

  orderNo = '';
  companyId: number | null = null;
  warehouseId: number | null = null;
  bomId: number | null = null;
  qtyPlanned = 0;
  qtyProduced = 0;
  productionCost = 0;
  status = 'DRAFT';
  isActive = true;

  get selectedStatusItems(): SingleDropdownOption[] {
    return this.statusOptions.filter((s) => s.label === this.status);
  }

  get selectedCompanyItems(): SingleDropdownOption[] {
    if (!this.companyId) return [];
    const found = this.companyOptions().find((o) => o.id === this.companyId);
    return found ? [found] : [{ id: this.companyId, label: `Company #${this.companyId}` }];
  }

  get selectedWarehouseItems(): SingleDropdownOption[] {
    if (!this.warehouseId) return [];
    const found = this.warehouseOptions().find((o) => o.id === this.warehouseId);
    return found
      ? [found]
      : [{ id: this.warehouseId, label: `Warehouse #${this.warehouseId}` }];
  }

  get selectedBomItems(): SingleDropdownOption[] {
    if (!this.bomId) return [];
    const found = this.bomOptions().find((o) => o.id === this.bomId);
    return found ? [found] : [{ id: this.bomId, label: `BOM #${this.bomId}` }];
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

    this.warehouseService.getWarehouses({ limit: 100 }).subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((w) => ({
          id: Number(w.id),
          label: w.code ? `${w.name} (${w.code})` : w.name,
        }));
        this.warehouseOptions.set(list);
      },
    });

    this.bomHeaderService.getBomHeaders({ limit: 100 }).subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((b) => ({
          id: Number(b.id),
          label: `${b.bomName} (v${b.version})`,
        }));
        this.bomOptions.set(list);
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['productionOrder']) {
      if (this.productionOrder) {
        this.orderNo = this.productionOrder.orderNo;
        this.companyId = this.productionOrder.companyId;
        this.companyName = this.productionOrder.companyName || '';
        this.warehouseId = this.productionOrder.warehouseId;
        this.warehouseName = this.productionOrder.warehouseName || '';
        this.bomId = this.productionOrder.bomId;
        this.bomName = this.productionOrder.bomName || '';
        this.qtyPlanned = Number(this.productionOrder.qtyPlanned ?? 0);
        this.qtyProduced = Number(this.productionOrder.qtyProduced ?? 0);
        this.productionCost = Number(this.productionOrder.productionCost ?? 0);
        this.status = this.productionOrder.status || 'DRAFT';
        this.isActive = this.productionOrder.isActive;
      } else if (this.open) {
        this.orderNo = '';
        this.companyId = null;
        this.companyName = '';
        this.warehouseId = null;
        this.warehouseName = '';
        this.bomId = null;
        this.bomName = '';
        this.qtyPlanned = 0;
        this.qtyProduced = 0;
        this.productionCost = 0;
        this.status = 'DRAFT';
        this.isActive = true;
      }
    }
  }

  companyName = '';
  warehouseName = '';
  bomName = '';

  onStatusChange(items: SingleDropdownOption[]): void {
    this.status = items[0]?.label || 'DRAFT';
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.companyId = items[0]?.id ?? null;
    this.companyName = items[0]?.label ?? '';
  }

  onWarehouseChange(items: SingleDropdownOption[]): void {
    this.warehouseId = items[0]?.id ?? null;
    this.warehouseName = items[0]?.label ?? '';
  }

  onBomChange(items: SingleDropdownOption[]): void {
    this.bomId = items[0]?.id ?? null;
    this.bomName = items[0]?.label ?? '';
  }

  onSubmit(): void {
    const trimmedOrderNo = this.orderNo.trim();
    if (!trimmedOrderNo || !this.companyId || !this.warehouseId || !this.bomId) return;

    this.save.emit({
      orderNo: trimmedOrderNo,
      companyId: Number(this.companyId),
      companyName: this.companyName || undefined,
      warehouseId: Number(this.warehouseId),
      warehouseName: this.warehouseName || undefined,
      bomId: Number(this.bomId),
      bomName: this.bomName || undefined,
      qtyPlanned: Number(this.qtyPlanned || 0),
      qtyProduced: Number(this.qtyProduced || 0),
      productionCost: Number(this.productionCost || 0),
      status: this.status || 'DRAFT',
      isActive: this.isActive,
    });
  }
}
