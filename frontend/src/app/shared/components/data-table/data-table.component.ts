import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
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
          </tr>
        </thead>
        <tbody>
          @if (!loading && rows.length === 0) {
            <tr>
              <td [attr.colspan]="columns.length || 1" class="empty-cell">
                {{ emptyText }}
              </td>
            </tr>
          } @else {
            @for (row of rows; track $index) {
              <tr>
                @for (col of columns; track col.key) {
                  <td>{{ row[col.key] }}</td>
                }
              </tr>
            }
          }
        </tbody>
      </table>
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
    `,
  ],
})
export class DataTableComponent {
  @Input() columns: TableColumn[] = [];
  @Input() rows: Record<string, unknown>[] = [];
  @Input() loading = false;
  @Input() loadingText = 'Loading data...';
  @Input() emptyText = 'No records found.';
}
