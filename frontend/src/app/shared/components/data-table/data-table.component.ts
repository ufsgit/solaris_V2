import { CommonModule } from '@angular/common';
import { Component, ContentChild, EventEmitter, Input, Output, TemplateRef } from '@angular/core';
import { LoaderComponent } from '../loader/loader.component';

export interface TableColumn {
  key: string;
  label: string;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, LoaderComponent],
  template: `
    <div class="table-wrapper">
      <div class="table-toolbar">
        <ng-content select="[table-toolbar]"></ng-content>
      </div>

      <div class="table-container">
        @if (loading) {
          <app-loader [overlay]="true" size="md" [label]="loadingText"></app-loader>
        }

        <table class="data-table">
          <thead>
            <tr>
              @for (col of columns; track col.key) {
                <th>{{ col.label }}</th>
              }
              @if (actionsTemplate) {
                <th>Actions</th>
              }
            </tr>
          </thead>
          <tbody>
            @if (!loading && rows.length === 0) {
              <tr>
                <td
                  [attr.colspan]="(columns.length || 1) + (actionsTemplate ? 1 : 0)"
                  class="empty-cell"
                >
                  {{ emptyText }}
                </td>
              </tr>
            } @else {
              @for (row of rows; track $index) {
                <tr>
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
      </div>

      @if (showPagination) {
        <div class="table-pagination">
          <span>Showing {{ showingStart }}–{{ showingEnd }} of {{ total }}</span>
          <div class="pagination-controls">
            <button type="button" [disabled]="page <= 1" (click)="pageChange.emit(1)">«</button>
            <button type="button" [disabled]="page <= 1" (click)="pageChange.emit(page - 1)">
              Previous
            </button>
            @for (p of pageNumbers; track p) {
              <button
                type="button"
                [class.active-page]="p === page"
                (click)="pageChange.emit(p)"
              >
                {{ p }}
              </button>
            }
            <button
              type="button"
              [disabled]="page >= totalPages"
              (click)="pageChange.emit(page + 1)"
            >
              Next
            </button>
            <button
              type="button"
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
      .table-container {
        position: relative;
        min-height: 140px;
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        overflow: hidden;
        background: var(--color-surface);
      }

      .data-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.9rem;
      }

      th,
      td {
        padding: 0.75rem 1rem;
        text-align: left;
        border-bottom: 1px solid var(--color-border);
      }

      th {
        background: var(--color-table-header);
        font-weight: 600;
        color: var(--color-text-secondary);
      }

      .empty-cell {
        text-align: center;
        color: var(--color-text-muted);
        padding: 2rem 1rem;
      }
      .table-pagination {
        position: sticky;
        bottom: 0;
        z-index: 25;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-top: 14px;
        padding: 12px 16px;
        background: var(--color-surface, #ffffff);
        border-top: 1px solid var(--color-border, #e2e8f0);
        box-shadow: 0 -4px 16px rgba(15, 23, 42, 0.06);
        font-size: 0.88rem;
      }

      .pagination-controls,
      .actions-cell {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .pagination-controls button {
        padding: 6px 11px;
        border-radius: 8px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        background: var(--surface-card, #ffffff);
        color: inherit;
        cursor: pointer;
      }

      .pagination-controls button.active-page {
        background: var(--accent, #2563eb);
        border-color: var(--accent, #2563eb);
        color: #ffffff;
      }

      .pagination-controls button:disabled {
        opacity: 0.5;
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
