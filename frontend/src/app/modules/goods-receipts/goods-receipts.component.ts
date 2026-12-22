import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { CardComponent } from '../../shared/components/card/card.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  GoodsReceiptPayload,
  GoodsReceiptRecord,
  GoodsReceiptService,
} from '../../services/goods-receipt.service';

@Component({
  selector: 'app-goods-receipts',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    ActionButtonComponent,
    CardComponent,
    ConfirmModalComponent,
    DataTableComponent,
    DebouncedSearchComponent,
  ],
  template: `
    <div class="um-shell">
      <app-navbar activeId="goods-receipts" />
      <main class="um-content">
        <section class="page-hero">
          <div class="hero-title-row">
            <div>
              <h1>Goods Receipts (GRN)</h1>
              <p class="grn-subtitle">Manage Goods Receipt Notes against Purchase Orders.</p>
            </div>
            <app-action-button
              variant="primary"
              label="+ New GRN"
              (clicked)="openCreateModal()"
            ></app-action-button>
          </div>
        </section>

        <app-card>
          <app-data-table
            [columns]="columns"
            [rows]="pagedTableRows()"
            [loading]="loading()"
            [showPagination]="true"
            [page]="page()"
            [limit]="limit"
            [total]="filteredReceipts().length"
            [totalPages]="totalPages()"
            (pageChange)="page.set($event)"
            emptyText="No goods receipts found."
          >
            <div table-toolbar class="grn-toolbar">
              <app-debounced-search
                placeholder="Search by GRN number, PO ID, or Warehouse ID..."
                [value]="searchTerm()"
                (searchChange)="searchTerm.set($event)"
              ></app-debounced-search>
              <span class="grn-count">
                {{ filteredReceipts().length }} {{ filteredReceipts().length === 1 ? 'record' : 'records' }}
              </span>
            </div>

            <ng-template #actions let-row>
              <div class="grn-actions">
                <app-action-button
                  variant="secondary"
                  size="sm"
                  label="Edit"
                  (clicked)="openEditModal(row)"
                ></app-action-button>
                <app-action-button
                  variant="danger"
                  size="sm"
                  label="Delete"
                  (clicked)="requestDelete(row)"
                ></app-action-button>
              </div>
            </ng-template>
          </app-data-table>
        </app-card>

        <app-confirm-modal
          [open]="!!pendingDeleteRow()"
          title="Delete Goods Receipt"
          [message]="'Are you sure you want to delete GRN ' + (pendingDeleteRow()?.grnNumber ?? '') + '?'"
          confirmLabel="Delete"
          [loading]="deleting()"
          (confirm)="confirmDelete()"
          (cancel)="pendingDeleteRow.set(null)"
        ></app-confirm-modal>
      </main>

      @if (isModalOpen()) {
        <div class="overlay-backdrop centered" (click)="closeModal()" role="presentation">
          <div
            class="modal-card grn-modal"
            (click)="$event.stopPropagation()"
            role="dialog"
            aria-modal="true"
            aria-label="Goods Receipt Form"
          >
            <div class="grn-modal-head">
              <h2>{{ editingId() ? 'Edit Goods Receipt' : 'New Goods Receipt' }}</h2>
            </div>

            @if (formError()) {
              <div class="grn-error">{{ formError() }}</div>
            }

            <form class="grn-form" (ngSubmit)="saveReceipt()">
              <div class="grn-form-grid">
                <div class="grn-field">
                  <label for="grnNumber">GRN Number <span class="req">*</span></label>
                  <input
                    id="grnNumber"
                    name="grnNumber"
                    type="text"
                    placeholder="e.g. GRN-2026-001"
                    [(ngModel)]="form.grnNumber"
                    required
                  />
                </div>

                <div class="grn-field">
                  <label for="receivedDate">Received Date <span class="req">*</span></label>
                  <input
                    id="receivedDate"
                    name="receivedDate"
                    type="date"
                    [(ngModel)]="form.receivedDate"
                    required
                  />
                </div>

                <div class="grn-field">
                  <label for="poId">PO ID <span class="req">*</span></label>
                  <input
                    id="poId"
                    name="poId"
                    type="number"
                    min="1"
                    placeholder="Purchase Order ID"
                    [(ngModel)]="form.poId"
                    required
                  />
                </div>

                <div class="grn-field">
                  <label for="warehouseId">Warehouse ID <span class="req">*</span></label>
                  <input
                    id="warehouseId"
                    name="warehouseId"
                    type="number"
                    min="1"
                    placeholder="Warehouse ID"
                    [(ngModel)]="form.warehouseId"
                    required
                  />
                </div>

                <div class="grn-field">
                  <label for="receivedBy">Received By (User ID) <span class="req">*</span></label>
                  <input
                    id="receivedBy"
                    name="receivedBy"
                    type="number"
                    min="1"
                    placeholder="User ID"
                    [(ngModel)]="form.receivedBy"
                    required
                  />
                </div>
              </div>

              <div class="grn-modal-footer">
                <button type="button" class="secondary-pill-btn" (click)="closeModal()">
                  Cancel
                </button>
                <button type="submit" class="primary-pill-btn" [disabled]="saving()">
                  {{ saving() ? 'Saving...' : editingId() ? 'Update GRN' : 'Save GRN' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .hero-title-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
      }
      .grn-subtitle {
        margin: 4px 0 0;
        font-size: 13px;
        color: #64748b;
      }
      .grn-card {
        padding: 20px 24px;
      }
      .grn-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 16px;
      }
      .grn-search {
        flex: 1;
        max-width: 380px;
        padding: 10px 14px;
        border: 1px solid #cbd5e1;
        border-radius: 999px;
        font-size: 13.5px;
        outline: none;
      }
      .grn-search:focus {
        border-color: #1951fc;
      }
      .grn-count {
        font-size: 12.5px;
        font-weight: 600;
        color: #64748b;
      }
      .grn-empty {
        text-align: center;
        padding: 32px 0;
        color: #64748b;
        font-size: 14px;
      }
      .grn-table-wrap {
        overflow-x: auto;
      }
      .grn-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13.5px;
      }
      .grn-table th,
      .grn-table td {
        padding: 12px 14px;
        text-align: left;
        border-bottom: 1px solid #f1f5f9;
      }
      .grn-table th {
        font-size: 12px;
        font-weight: 700;
        color: #475569;
        text-transform: uppercase;
        letter-spacing: 0.03em;
      }
      .grn-strong {
        font-weight: 600;
        color: #03195b;
      }
      .grn-actions-col {
        text-align: right !important;
      }
      .grn-actions {
        display: inline-flex;
        gap: 8px;
      }
      .grn-modal {
        width: min(560px, 92vw);
        padding: 24px;
      }
      .grn-modal-head h2 {
        margin: 0 0 16px;
        font-size: 18px;
        color: #03195b;
      }
      .grn-error {
        margin-bottom: 14px;
        padding: 10px 12px;
        border-radius: 8px;
        background: #fef2f2;
        border: 1px solid #fecaca;
        color: #b91c1c;
        font-size: 13px;
      }
      .grn-form-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }
      .grn-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .grn-field label {
        font-size: 12.5px;
        font-weight: 600;
        color: #334155;
      }
      .grn-field input {
        padding: 10px 12px;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        font-size: 13.5px;
      }
      .req {
        color: #dc2626;
      }
      .grn-modal-footer {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 20px;
        padding-top: 14px;
        border-top: 1px solid #f1f5f9;
      }
      @media (max-width: 640px) {
        .grn-form-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class GoodsReceiptsComponent implements OnInit {
  private readonly service = inject(GoodsReceiptService);

  readonly columns: TableColumn[] = [
    { key: 'id', label: 'ID' },
    { key: 'grnNumber', label: 'GRN Number' },
    { key: 'poId', label: 'PO ID' },
    { key: 'warehouseId', label: 'Warehouse ID' },
    { key: 'receivedDate', label: 'Received Date' },
    { key: 'receivedBy', label: 'Received By' },
  ];

  readonly limit = 10;
  readonly page = signal(1);
  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredReceipts().length / this.limit))
  );
  readonly pagedTableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit;
    return this.filteredReceipts()
      .slice(start, start + this.limit) as unknown as Record<string, unknown>[];
  });

  readonly receipts = signal<GoodsReceiptRecord[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly pendingDeleteRow = signal<GoodsReceiptRecord | null>(null);
  readonly searchTerm = signal('');
  readonly isModalOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly formError = signal('');

  readonly filteredReceipts = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    if (!q) return this.receipts();
    return this.receipts().filter(
      (r) =>
        r.grnNumber.toLowerCase().includes(q) ||
        String(r.poId).includes(q) ||
        String(r.warehouseId).includes(q)
    );
  });

  form: GoodsReceiptPayload = {
    poId: 0,
    warehouseId: 0,
    grnNumber: '',
    receivedDate: '',
    receivedBy: 0,
  };

  ngOnInit(): void {
    this.loadReceipts();
  }

  loadReceipts(): void {
    this.loading.set(true);
    this.service.listGoodsReceipts().subscribe({
      next: (res) => {
        this.receipts.set(res.data || []);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  openCreateModal(): void {
    this.editingId.set(null);
    this.formError.set('');
    this.form = {
      poId: 0,
      warehouseId: 0,
      grnNumber: '',
      receivedDate: new Date().toISOString().slice(0, 10),
      receivedBy: 0,
    };
    this.isModalOpen.set(true);
  }

  openEditModal(row: GoodsReceiptRecord): void {
    this.editingId.set(row.id);
    this.formError.set('');
    this.form = {
      poId: row.poId,
      warehouseId: row.warehouseId,
      grnNumber: row.grnNumber,
      receivedDate: row.receivedDate,
      receivedBy: row.receivedBy,
    };
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  saveReceipt(): void {
    this.formError.set('');
    this.saving.set(true);
    const id = this.editingId();
    const req$ = id
      ? this.service.updateGoodsReceipt(id, this.form)
      : this.service.createGoodsReceipt(this.form);

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.isModalOpen.set(false);
        this.loadReceipts();
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(err?.error?.message || 'Failed to save goods receipt.');
      },
    });
  }

  requestDelete(row: GoodsReceiptRecord): void {
    this.pendingDeleteRow.set(row);
  }

  confirmDelete(): void {
    const row = this.pendingDeleteRow();
    if (!row) return;
    this.deleting.set(true);
    this.service.deleteGoodsReceipt(row.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.pendingDeleteRow.set(null);
        this.loadReceipts();
      },
      error: () => {
        this.deleting.set(false);
      },
    });
  }
}
