import { CommonModule } from '@angular/common';
import { Component, DestroyRef, Input, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin, map } from 'rxjs';
import { ApiService } from '../../../services/api.service';
import { PrintService } from '../../../services/print.service';

export interface PendingPrintItem {
  index: number;
  leadId: number;
  leadName: string;
  phone: string;
  email: string;
  createdDate: string;
  employee: string;
  priority: string;
  statusName: string;
  statusTypeName: string;
  statusColor: string;
  followUpDate: string;
}

export interface PendingPrintPayload {
  companyName: string;
  primaryColor: string;
  generatedAt: string;
  requestedBy: string;
  search: string;
  total: number;
  items: PendingPrintItem[];
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

@Component({
  selector: 'app-pending-print-button',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      type="button"
      class="nav-print-pdf-btn"
      [disabled]="printing()"
      (click)="onPrintClick()"
      title="Print Pending Follow-ups PDF"
    >
      <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fill-rule="evenodd"
          d="M5 2.75C5 1.784 5.784 1 6.75 1h6.5c.966 0 1.75.784 1.75 1.75v3.552c.377.046.752.097 1.126.153A2.212 2.212 0 0 1 18 8.653v4.097A2.25 2.25 0 0 1 15.75 15h-.241l.305 1.984A1.75 1.75 0 0 1 14.084 19H5.915a1.75 1.75 0 0 1-1.73-2.016L4.492 15H4.25A2.25 2.25 0 0 1 2 12.75V8.653c0-1.082.775-2.034 1.874-2.198.374-.056.75-.107 1.126-.153V2.75Zm1.5 0v3.379a49.71 49.71 0 0 1 7 0V2.75a.25.25 0 0 0-.25-.25h-6.5a.25.25 0 0 0-.25.25Zm-1.01 11.75a.25.25 0 0 0-.247.212l-.388 2.523a.25.25 0 0 0 .247.265h8.17a.25.25 0 0 0 .247-.265l-.388-2.523a.25.25 0 0 0-.247-.212H5.49Z"
          clip-rule="evenodd"
        />
      </svg>
      <span>{{ printing() ? 'Preparing...' : label }}</span>
    </button>
  `,
  styles: [
    `
      .nav-print-pdf-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 14px;
        border: 1px solid var(--color-border);
        border-radius: var(--radius-pill, 9999px);
        background: var(--color-surface-subtle);
        color: var(--color-text);
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        transition:
          background-color 0.18s ease,
          border-color 0.18s ease,
          transform 0.16s ease;
      }

      .nav-print-pdf-btn svg {
        width: 15px;
        height: 15px;
        flex-shrink: 0;
        color: var(--color-primary);
      }

      .nav-print-pdf-btn:hover:not(:disabled) {
        background: var(--color-primary-soft);
        border-color: var(--color-primary-border);
        transform: translateY(-1px);
      }

      .nav-print-pdf-btn:disabled {
        opacity: 0.6;
        cursor: wait;
      }
    `,
  ],
})
export class PendingPrintButtonComponent {
  private readonly api = inject(ApiService);
  private readonly printService = inject(PrintService);
  private readonly destroyRef = inject(DestroyRef);

  @Input() search = '';
  @Input() label = 'Print PDF';

  readonly printing = signal(false);

  onPrintClick(): void {
    if (this.printing()) return;
    this.printing.set(true);

    const params: Record<string, string> = {};
    if (this.search?.trim()) {
      params['search'] = this.search.trim();
    }

    forkJoin({
      payload: this.api
        .get<ApiResponse<PendingPrintPayload>>('/web/print/pending', params)
        .pipe(map((res) => res.data)),
      template: this.printService.loadTemplate('/print/pending/index.html'),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.printing.set(false))
      )
      .subscribe({
        next: ({ payload, template }) => {
          const html = this.renderHtml(template, payload);
          this.printService.printHtml(html);
        },
        error: () => {},
      });
  }

  private renderHtml(template: string, payload: PendingPrintPayload): string {
    const esc = (v: unknown) => this.printService.escapeHtml(v);
    const metaParts = [`Generated: ${payload.generatedAt}`];
    if (payload.requestedBy) metaParts.push(`By: ${payload.requestedBy}`);
    if (payload.search) metaParts.push(`Filter: "${payload.search}"`);

    const rowsHtml =
      payload.items.length === 0
        ? `<tr><td colspan="7" class="empty-row">No pending follow-ups found.</td></tr>`
        : payload.items
            .map(
              (item) => `
          <tr>
            <td>${item.index}</td>
            <td>
              <div class="lead-name">${esc(item.leadName)}</div>
              <div class="lead-sub">${esc(item.phone)}${item.email ? ' · ' + esc(item.email) : ''}</div>
            </td>
            <td>${esc(item.createdDate)}</td>
            <td><strong>${esc(item.employee)}</strong></td>
            <td>${esc(item.priority)}</td>
            <td>
              <span class="status-pill">${esc(item.statusName)}</span>
              ${item.statusTypeName ? `<div class="lead-sub">${esc(item.statusTypeName)}</div>` : ''}
            </td>
            <td class="followup-date">${esc(item.followUpDate)}</td>
          </tr>`
            )
            .join('');

    return template
      .replace(/\{\{COMPANY_NAME\}\}/g, esc(payload.companyName))
      .replace(/\/\*PRIMARY_COLOR\*\/#ea580c/g, esc(payload.primaryColor))
      .replace(/\{\{META_LINE\}\}/g, esc(metaParts.join('  •  ')))
      .replace(/\{\{TOTAL_COUNT\}\}/g, String(payload.total))
      .replace(/\{\{ROWS_HTML\}\}/g, rowsHtml);
  }
}
