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
import { PurchaseOrder, SavePurchaseOrderPayload } from '../../../models/purchase-order.model';
import { SupplierService } from '../../../services/supplier.service';
import { WarehouseService } from '../../../services/warehouse.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import { DatePickerComponent } from '../../../shared/components/date-picker/date-picker.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

@Component({
  selector: 'app-purchase-order-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ActionButtonComponent,
    DatePickerComponent,
    DropdownComponent,
  ],
  template: `
    @if (open) {
      <div class="po-modal-backdrop" (click)="close.emit()">
        <div class="po-modal" (click)="$event.stopPropagation()">
          <div class="po-modal-head">
            <h3>{{ purchaseOrder ? 'Edit Purchase Order' : 'Add Purchase Order' }}</h3>
            <button type="button" class="po-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="po-modal-body" (ngSubmit)="onSubmit()">
            <div class="po-grid">
              <label class="po-field">
                <span>PO Number *</span>
                <input
                  type="text"
                  [(ngModel)]="poNumber"
                  name="poNumber"
                  placeholder="e.g. PO-2026-001"
                  maxlength="50"
                  required
                />
              </label>

              <label class="po-field">
                <span>Order Date *</span>
                <app-date-picker [(ngModel)]="orderDate" name="orderDate" />
              </label>

              <div class="po-field">
                <span>Company *</span>
                <app-dropdown
                  type="company"
                  placeholder="Select Company"
                  [selectedItems]="selectedCompanyItems"
                  (selectionChange)="onCompanyChange($event)"
                />
              </div>

              <div class="po-field">
                <span>Warehouse *</span>
                <app-dropdown
                  [staticOptions]="warehouseOptions()"
                  placeholder="Select Warehouse"
                  [selectedItems]="selectedWarehouseItems"
                  (selectionChange)="onWarehouseChange($event)"
                />
              </div>

              <div class="po-field">
                <span>Supplier *</span>
                <app-dropdown
                  [staticOptions]="supplierOptions()"
                  placeholder="Select Supplier"
                  [selectedItems]="selectedSupplierItems"
                  (selectionChange)="onSupplierChange($event)"
                />
              </div>

              <label class="po-field">
                <span>Total Amount</span>
                <input
                  type="number"
                  [(ngModel)]="totalAmount"
                  name="totalAmount"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                />
              </label>
            </div>

            <div class="po-field">
              <span>Status</span>
              <app-dropdown
                [staticOptions]="statusOptions"
                placeholder="Select status"
                [selectedItems]="selectedStatusItems"
                (selectionChange)="onStatusChange($event)"
              />
            </div>

            <div class="po-modal-actions">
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
                [label]="purchaseOrder ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .po-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .po-modal {
        width: 100%;
        max-width: 540px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .po-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .po-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .po-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .po-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .po-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 560px) {
        .po-grid {
          grid-template-columns: 1fr;
        }
      }
      .po-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .po-field input[type='text'],
      .po-field input[type='number'] {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--surface-card, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .po-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class PurchaseOrderModalComponent implements OnInit, OnChanges {
  private readonly warehouseService = inject(WarehouseService);
  private readonly supplierService = inject(SupplierService);

  @Input() open = false;
  @Input() saving = false;
  @Input() purchaseOrder: PurchaseOrder | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SavePurchaseOrderPayload>();

  readonly warehouseOptions = signal<SingleDropdownOption[]>([]);
  readonly supplierOptions = signal<SingleDropdownOption[]>([]);

  readonly statusOptions: SingleDropdownOption[] = [
    { id: 1, label: 'DRAFT' },
    { id: 2, label: 'PENDING' },
    { id: 3, label: 'APPROVED' },
    { id: 4, label: 'ORDERED' },
    { id: 5, label: 'RECEIVED' },
    { id: 6, label: 'CANCELLED' },
  ];

  poNumber = '';
  orderDate = this.getTodayIso();
  companyId: number | null = null;
  warehouseId: number | null = null;
  warehouseName: string | null = null;
  supplierId: number | null = null;
  supplierName: string | null = null;
  totalAmount = 0;
  status = 'DRAFT';

  selectedCompanyItems: SingleDropdownOption[] = [];
  selectedWarehouseItems: SingleDropdownOption[] = [];
  selectedSupplierItems: SingleDropdownOption[] = [];

  get selectedStatusItems(): SingleDropdownOption[] {
    return this.statusOptions.filter((o) => o.label === this.status);
  }

  ngOnInit(): void {
    this.warehouseService.getWarehouses({ status: 'active', limit: 200 }).subscribe({
      next: (res) => {
        this.warehouseOptions.set(
          (res.data ?? []).map((w) => ({ id: w.id, label: w.name }))
        );
      },
    });
    this.supplierService.getSuppliers({ status: 'active', limit: 200 }).subscribe({
      next: (res) => {
        this.supplierOptions.set(
          (res.data ?? []).map((s) => ({ id: s.id, label: s.name }))
        );
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['purchaseOrder']) {
      if (this.purchaseOrder) {
        this.poNumber = this.purchaseOrder.poNumber;
        this.orderDate = this.purchaseOrder.orderDate || this.getTodayIso();
        this.companyId = this.purchaseOrder.companyId;
        this.warehouseId = this.purchaseOrder.warehouseId;
        this.warehouseName = this.purchaseOrder.warehouseName ?? null;
        this.supplierId = this.purchaseOrder.supplierId;
        this.supplierName = this.purchaseOrder.supplierName ?? null;
        this.totalAmount = Number(this.purchaseOrder.totalAmount ?? 0);
        this.status = this.purchaseOrder.status || 'DRAFT';

        this.selectedCompanyItems = this.companyId
          ? [{ id: this.companyId, label: `Company #${this.companyId}` }]
          : [];
        const matchedWh = this.warehouseOptions().find((w) => Number(w.id) === this.warehouseId);
        this.selectedWarehouseItems = this.warehouseId
          ? [matchedWh ?? { id: this.warehouseId, label: this.warehouseName || `Warehouse #${this.warehouseId}` }]
          : [];
        const matchedSup = this.supplierOptions().find((s) => Number(s.id) === this.supplierId);
        this.selectedSupplierItems = this.supplierId
          ? [matchedSup ?? { id: this.supplierId, label: this.supplierName || `Supplier #${this.supplierId}` }]
          : [];
      } else if (this.open) {
        this.poNumber = '';
        this.orderDate = this.getTodayIso();
        this.companyId = null;
        this.warehouseId = null;
        this.warehouseName = null;
        this.supplierId = null;
        this.supplierName = null;
        this.totalAmount = 0;
        this.status = 'DRAFT';
        this.selectedCompanyItems = [];
        this.selectedWarehouseItems = [];
        this.selectedSupplierItems = [];
      }
    }
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.selectedCompanyItems = items;
    this.companyId = items[0] ? Number(items[0].id) : null;
  }

  onWarehouseChange(items: SingleDropdownOption[]): void {
    this.selectedWarehouseItems = items;
    this.warehouseId = items[0] ? Number(items[0].id) : null;
    this.warehouseName = items[0]?.label ?? null;
  }

  onSupplierChange(items: SingleDropdownOption[]): void {
    this.selectedSupplierItems = items;
    this.supplierId = items[0] ? Number(items[0].id) : null;
    this.supplierName = items[0]?.label ?? null;
  }

  onStatusChange(items: SingleDropdownOption[]): void {
    this.status = items[0]?.label || 'DRAFT';
  }

  onSubmit(): void {
    const trimmedPo = this.poNumber.trim();
    if (!trimmedPo || !this.companyId || !this.warehouseId || !this.supplierId || !this.orderDate) {
      return;
    }

    this.save.emit({
      poNumber: trimmedPo,
      orderDate: this.orderDate,
      companyId: Number(this.companyId),
      warehouseId: Number(this.warehouseId),
      warehouseName: this.warehouseName,
      supplierId: Number(this.supplierId),
      supplierName: this.supplierName,
      totalAmount: Number(this.totalAmount || 0),
      status: this.status || 'DRAFT',
    });
  }

  private getTodayIso(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
