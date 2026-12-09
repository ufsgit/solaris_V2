import { CommonModule } from '@angular/common';
import {
  Component,
  ContentChild,
  EventEmitter,
  Input,
  Output,
  TemplateRef,
  ViewEncapsulation,
} from '@angular/core';
import { LoaderComponent } from '../loader/loader.component';

export interface TableColumn {
  key: string;
  label: string;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, LoaderComponent],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="table-wrapper">
      <div class="table-toolbar">
        <ng-content select="[table-toolbar]"></ng-content>
      </div>

      <div class="table-container">
        @if (loading) {
          <app-loader [overlay]="true" size="md" [label]="loadingText"></app-loader>
        }

        <div class="table-scroll">
          @if (columns.length > 0) {
            <table class="data-table">
              <thead>
                <tr>
                  @for (col of columns; track col.key) {
                    <th>{{ col.label }}</th>
                  }
                  @if (actionsTemplate) {
                    <th class="actions-header">Actions</th>
                  }
                </tr>
              </thead>
              <tbody>
                @if (!loading && rows.length === 0) {
                  <tr class="empty-row">
                    <td
                      [attr.colspan]="(columns.length || 1) + (actionsTemplate ? 1 : 0)"
                      class="empty-cell"
                    >
                      <div class="empty-state">
                        <span class="empty-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              d="M20 13V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7m16 0v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-5m16 0h-2.586a1 1 0 0 0-.707.293l-2.414 2.414a1 1 0 0 1-.707.293h-3.172a1 1 0 0 1-.707-.293l-2.414-2.414A1 1 0 0 0 6.586 13H4"
                            />
                          </svg>
                        </span>
                        <span class="empty-text">{{ emptyText }}</span>
                      </div>
                    </td>
                  </tr>
                } @else {
                  @for (row of rows; track row['id'] ?? $index) {
                    <tr class="data-row">
                      @for (col of columns; track col.key) {
                        <td>{{ row[col.key] }}</td>
                      }
                      @if (actionsTemplate) {
                        <td class="actions-cell">
                          <ng-container
                            *ngTemplateOutlet="actionsTemplate; context: { $implicit: row }"
                          ></ng-container>
                        </td>
                      }
                    </tr>
                  }
                }
              </tbody>
            </table>
          } @else {
            <ng-content></ng-content>
          }
        </div>
      </div>

      @if (showPagination) {
        <div class="table-pagination">
          <span class="pagination-summary">
            Showing <strong>{{ showingStart }}–{{ showingEnd }}</strong> of <strong>{{ total }}</strong>
          </span>
          <div class="pagination-controls">
            <button
              type="button"
              class="page-btn"
              aria-label="First page"
              [disabled]="page <= 1"
              (click)="pageChange.emit(1)"
            >
              «
            </button>
            <button
              type="button"
              class="page-btn"
              [disabled]="page <= 1"
              (click)="pageChange.emit(page - 1)"
            >
              Previous
            </button>
            @for (p of pageNumbers; track p) {
              <button
                type="button"
                class="page-btn page-num"
                [class.active-page]="p === page"
                (click)="pageChange.emit(p)"
              >
                {{ p }}
              </button>
            }
            <button
              type="button"
              class="page-btn"
              [disabled]="page >= totalPages"
              (click)="pageChange.emit(page + 1)"
            >
              Next
            </button>
            <button
              type="button"
              class="page-btn"
              aria-label="Last page"
              [disabled]="page >= totalPages"
              (click)="pageChange.emit(totalPages)"
            >
              »
            </button>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .table-wrapper {
        background: var(--color-surface);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow-card);
        overflow: hidden;
        transition: box-shadow 0.24s ease, border-color 0.24s ease;
      }

      .table-toolbar {
        padding: 14px 18px;
        border-bottom: 1px solid var(--color-border);
        background: var(--color-surface);
      }

      .table-toolbar:empty {
        display: none;
      }

      .table-container {
        position: relative;
        min-height: 160px;
        background: var(--color-surface);
      }

      .table-scroll {
        width: 100%;
        overflow-x: auto;
        scrollbar-width: thin;
        scrollbar-color: var(--color-border-hover) transparent;
      }

      .data-table {
        width: 100%;
        border-collapse: separate;
        border-spacing: 0;
        font-size: 0.875rem;
        color: var(--color-text);
        font-variant-numeric: tabular-nums;
      }

      thead th {
        position: sticky;
        top: 0;
        z-index: 10;
        padding: 0.825rem 1.15rem;
        text-align: left;
        background: var(--color-table-header);
        border-bottom: 1px solid var(--color-border);
        font-size: 0.72rem;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--color-text-muted);
        white-space: nowrap;
      }

      thead th.actions-header {
        text-align: right;
      }

      tbody td {
        padding: 0.9rem 1.15rem;
        text-align: left;
        border-bottom: 1px solid var(--color-border);
        color: var(--color-text-secondary);
        vertical-align: middle;
        transition: background-color 0.18s ease, color 0.18s ease;
      }

      tbody tr.data-row:last-child td {
        border-bottom: none;
      }

      tbody tr.data-row:hover td {
        background: var(--color-surface-subtle);
        color: var(--color-text);
      }

      .actions-cell {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 6px;
        white-space: nowrap;
      }

      .empty-row td.empty-cell {
        border-bottom: none;
        padding: 3rem 1.5rem;
        text-align: center;
      }

      .empty-state {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
      }

      .empty-icon {
        width: 42px;
        height: 42px;
        border-radius: var(--radius-pill);
        background: var(--color-surface-muted);
        color: var(--color-text-faint);
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .empty-icon svg {
        width: 20px;
        height: 20px;
      }

      .empty-text {
        font-size: 0.875rem;
        font-weight: 500;
        color: var(--color-text-muted);
      }

      .table-pagination {
        position: sticky;
        bottom: 0;
        z-index: 20;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 18px;
        background: var(--color-surface-subtle);
        border-top: 1px solid var(--color-border);
        font-size: 0.82rem;
        color: var(--color-text-muted);
      }

      .pagination-summary strong {
        color: var(--color-text);
        font-weight: 600;
      }

      .pagination-controls {
        display: flex;
        align-items: center;
        gap: 5px;
      }

      .page-btn {
        min-width: 32px;
        height: 32px;
        padding: 0 10px;
        border-radius: var(--radius-sm);
        border: 1px solid var(--color-border);
        background: var(--color-surface);
        color: var(--color-text-secondary);
        font-size: 0.8rem;
        font-weight: 500;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition:
          background-color 0.16s ease,
          border-color 0.16s ease,
          color 0.16s ease,
          transform 0.14s ease,
          box-shadow 0.16s ease;
      }

      .page-btn:hover:not(:disabled):not(.active-page) {
        background: var(--color-surface-muted);
        border-color: var(--color-border-hover);
        color: var(--color-text);
        transform: translateY(-1px);
      }

      .page-btn.active-page {
        background: var(--color-primary);
        border-color: var(--color-primary);
        color: var(--color-on-primary);
        font-weight: 600;
        box-shadow: 0 2px 8px var(--color-primary-ring);
      }

      .page-btn.active-page:hover {
        background: var(--color-primary-hover);
        border-color: var(--color-primary-hover);
      }

      .page-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
    `,
  ],
})
export class DataTableComponent {
  @ContentChild('actions') actionsTemplate?: TemplateRef<unknown>;

  @Input() columns: TableColumn[] = [];
  @Input() rows: Record<string, unknown>[] = [];
  @Input() loading = false;
  @Input() loadingText = 'Loading data...';
  @Input() emptyText = 'No records found.';
  @Input() showPagination = false;
  @Input() page = 1;
  @Input() limit = 10;
  @Input() total = 0;
  @Input() totalPages = 1;

  @Output() readonly pageChange = new EventEmitter<number>();

  get showingStart(): number {
    return this.total === 0 ? 0 : (this.page - 1) * this.limit + 1;
  }

  get showingEnd(): number {
    return Math.min(this.page * this.limit, this.total);
  }

  get pageNumbers(): number[] {
    return Array.from({ length: Math.max(1, this.totalPages) }, (_, i) => i + 1);
  }
}
