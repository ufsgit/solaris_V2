import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-page-inition',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="pi-bar" role="navigation" aria-label="Pagination">
      <!-- Left: Summary + Progress + Optional Rows Selector -->
      <div class="pi-meta">
        <div class="pi-summary-pill">
          <span class="pi-live-dot" aria-hidden="true"></span>
          <span class="pi-summary-text">
            <strong>{{ showingStart }}–{{ showingEnd }}</strong>
            <span class="pi-muted">of</span>
            <strong>{{ total }}</strong>
          </span>
        </div>

        <div class="pi-progress-wrap" [title]="'Page ' + page + ' of ' + safeTotalPages">
          <span class="pi-progress-label">{{ page }} / {{ safeTotalPages }}</span>
          <div class="pi-progress-track" aria-hidden="true">
            <div class="pi-progress-fill" [style.width.%]="progressPercent"></div>
          </div>
        </div>

        @if (pageSizeOptions?.length) {
          <label class="pi-rows-select">
            <span>Rows</span>
            <select
              [ngModel]="limit"
              (ngModelChange)="pageSizeChange.emit($event)"
              aria-label="Rows per page"
            >
              @for (size of pageSizeOptions; track size) {
                <option [ngValue]="size">{{ size }}</option>
              }
            </select>
          </label>
        }
      </div>

      <!-- Right: Floating Glass Dock Controls -->
      <div class="pi-dock">
        <button
          type="button"
          class="pi-btn pi-icon-btn"
          aria-label="First page"
          title="First page"
          [disabled]="page <= 1"
          (click)="goToPage(1)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="11 17 6 12 11 7"></polyline>
            <polyline points="18 17 13 12 18 7"></polyline>
          </svg>
        </button>

        <button
          type="button"
          class="pi-btn pi-nav-btn pi-prev"
          aria-label="Previous page"
          [disabled]="page <= 1"
          (click)="goToPage(page - 1)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
          <span>Prev</span>
        </button>

        <div class="pi-pages">
          @for (item of visiblePages; track $index) {
            @if (item === 'ellipsis') {
              <span class="pi-ellipsis" aria-hidden="true">•••</span>
            } @else {
              <button
                type="button"
                class="pi-btn pi-page-btn"
                [class.is-active]="item === page"
                [attr.aria-current]="item === page ? 'page' : null"
                (click)="goToPage(item)"
              >
                <span class="pi-page-num">{{ item }}</span>
              </button>
            }
          }
        </div>

        <button
          type="button"
          class="pi-btn pi-nav-btn pi-next"
          aria-label="Next page"
          [disabled]="page >= safeTotalPages"
          (click)="goToPage(page + 1)"
        >
          <span>Next</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </button>

        <button
          type="button"
          class="pi-btn pi-icon-btn"
          aria-label="Last page"
          title="Last page"
          [disabled]="page >= safeTotalPages"
          (click)="goToPage(safeTotalPages)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="13 17 18 12 13 7"></polyline>
            <polyline points="6 17 11 12 6 7"></polyline>
          </svg>
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .pi-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.75rem 1.125rem;
        border-top: 1px solid color-mix(in srgb, var(--color-border) 55%, transparent);
        background: linear-gradient(
          180deg,
          color-mix(in srgb, var(--color-surface) 60%, transparent),
          color-mix(in srgb, var(--color-surface-muted) 45%, transparent)
        );
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        font-size: 0.8125rem;
        color: var(--color-text-muted);
        flex-wrap: wrap;
        animation: piReveal 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
      }

      @keyframes piReveal {
        from {
          opacity: 0;
          transform: translateY(8px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      /* Left Meta Section */
      .pi-meta {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        flex-wrap: wrap;
      }

      .pi-summary-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.3rem 0.7rem;
        border-radius: 999px;
        background: color-mix(in srgb, var(--color-surface) 80%, transparent);
        border: 1px solid color-mix(in srgb, var(--color-border) 65%, transparent);
        box-shadow: 0 2px 8px -4px rgba(15, 23, 42, 0.12);
      }

      .pi-live-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
        background: var(--color-accent);
        box-shadow: 0 0 10px color-mix(in srgb, var(--color-accent) 75%, transparent);
        animation: piPulse 2.2s ease-in-out infinite;
      }

      @keyframes piPulse {
        0%,
        100% {
          transform: scale(0.95);
          opacity: 0.8;
        }
        50% {
          transform: scale(1.3);
          opacity: 1;
        }
      }

      .pi-summary-text {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        font-variant-numeric: tabular-nums;
      }

      .pi-summary-text strong {
        color: var(--color-text);
        font-weight: 600;
      }

      .pi-muted {
        opacity: 0.75;
      }

      .pi-progress-wrap {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.28rem 0.65rem;
        border-radius: 999px;
        background: color-mix(in srgb, var(--color-accent) 9%, transparent);
        border: 1px solid color-mix(in srgb, var(--color-accent) 22%, transparent);
      }

      .pi-progress-label {
        font-size: 0.73rem;
        font-weight: 600;
        color: var(--color-accent);
        font-variant-numeric: tabular-nums;
      }

      .pi-progress-track {
        width: 42px;
        height: 4px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--color-accent) 20%, transparent);
        overflow: hidden;
      }

      .pi-progress-fill {
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, #2563eb, #6366f1);
        box-shadow: 0 0 8px rgba(59, 130, 246, 0.55);
        transition: width 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
      }

      .pi-rows-select {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        padding: 0.2rem 0.35rem 0.2rem 0.6rem;
        border-radius: 999px;
        background: color-mix(in srgb, var(--color-surface) 75%, transparent);
        border: 1px solid color-mix(in srgb, var(--color-border) 65%, transparent);
        font-size: 0.76rem;
      }

      .pi-rows-select select {
        height: 22px;
        padding: 0 0.35rem;
        border-radius: 999px;
        border: none;
        background: color-mix(in srgb, var(--color-surface-muted) 85%, transparent);
        color: var(--color-text);
        font-family: inherit;
        font-size: 0.76rem;
        font-weight: 600;
        cursor: pointer;
        outline: none;
      }

      /* Right Floating Dock */
      .pi-dock {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        padding: 0.32rem;
        border-radius: 999px;
        background: color-mix(in srgb, var(--color-surface) 92%, #f8fafc);
        border: 1px solid color-mix(in srgb, var(--color-border) 85%, rgba(59, 130, 246, 0.25));
        box-shadow:
          0 10px 28px -8px rgba(15, 23, 42, 0.18),
          0 2px 6px -1px rgba(15, 23, 42, 0.06),
          inset 0 1px 0 rgba(255, 255, 255, 0.6);
        transition: box-shadow 0.3s ease, transform 0.3s ease;
      }

      .pi-dock:hover {
        box-shadow:
          0 14px 32px -8px rgba(37, 99, 235, 0.2),
          0 4px 10px -2px rgba(15, 23, 42, 0.08),
          inset 0 1px 0 rgba(255, 255, 255, 0.7);
      }

      .pi-pages {
        display: inline-flex;
        align-items: center;
        gap: 0.2rem;
        padding: 0 0.15rem;
      }

      .pi-btn {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.25rem;
        height: 32px;
        min-width: 32px;
        padding: 0 0.55rem;
        border-radius: 999px;
        border: 1px solid transparent;
        background: transparent;
        color: var(--color-text-muted);
        font-family: inherit;
        font-size: 0.8125rem;
        font-weight: 500;
        cursor: pointer;
        user-select: none;
        overflow: hidden;
        transition:
          transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1),
          background-color 0.2s ease,
          color 0.2s ease,
          border-color 0.2s ease,
          box-shadow 0.25s ease;
      }

      .pi-icon-btn {
        width: 32px;
        padding: 0;
      }

      .pi-btn svg {
        width: 14px;
        height: 14px;
        flex-shrink: 0;
        transition: transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1);
      }

      .pi-btn:hover:not(:disabled):not(.is-active) {
        background: color-mix(in srgb, var(--color-surface-muted) 90%, transparent);
        color: var(--color-text);
        transform: translateY(-2px);
        box-shadow: 0 4px 12px -4px rgba(15, 23, 42, 0.18);
      }

      .pi-prev:hover:not(:disabled) svg {
        transform: translateX(-2px);
      }

      .pi-next:hover:not(:disabled) svg {
        transform: translateX(2px);
      }

      .pi-btn:active:not(:disabled) {
        transform: scale(0.92);
      }

      .pi-btn:disabled {
        opacity: 0.32;
        cursor: not-allowed;
      }

      .pi-page-btn {
        min-width: 32px;
        padding: 0 0.45rem;
        font-variant-numeric: tabular-nums;
      }

      .pi-page-btn.is-active {
        background: linear-gradient(135deg, #2563eb, #3b82f6, #6366f1);
        color: #ffffff;
        font-weight: 700;
        border-color: rgba(255, 255, 255, 0.35);
        box-shadow:
          0 6px 18px -2px rgba(37, 99, 235, 0.55),
          0 0 0 2px rgba(59, 130, 246, 0.18),
          inset 0 1px 1px rgba(255, 255, 255, 0.4);
        transform: translateY(-1px) scale(1.08);
      }

      .pi-page-btn.is-active::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(
          110deg,
          transparent 25%,
          rgba(255, 255, 255, 0.28) 50%,
          transparent 75%
        );
        transform: translateX(-100%);
        animation: piShimmer 2.8s ease-in-out infinite;
      }

      @keyframes piShimmer {
        0%,
        60% {
          transform: translateX(-100%);
        }
        100% {
          transform: translateX(100%);
        }
      }

      .pi-ellipsis {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 26px;
        height: 32px;
        font-size: 0.68rem;
        letter-spacing: 0.08em;
        color: var(--color-text-muted);
        opacity: 0.6;
        user-select: none;
      }

      @media (max-width: 640px) {
        .pi-bar {
          justify-content: center;
          padding: 0.75rem;
        }
        .pi-nav-btn span {
          display: none;
        }
      }
    `,
  ],
})
export class PageInitionComponent {
  @Input() page = 1;
  @Input() limit = 10;
  @Input() total = 0;
  @Input() totalPages = 1;
  @Input() pageSizeOptions?: number[];

  @Output() readonly pageChange = new EventEmitter<number>();
  @Output() readonly pageSizeChange = new EventEmitter<number>();

  get safeTotalPages(): number {
    return Math.max(1, this.totalPages);
  }

  get showingStart(): number {
    return this.total === 0 ? 0 : (this.page - 1) * this.limit + 1;
  }

  get showingEnd(): number {
    return Math.min(this.page * this.limit, this.total);
  }

  get progressPercent(): number {
    return Math.min(100, Math.max(0, (this.page / this.safeTotalPages) * 100));
  }

  get visiblePages(): Array<number | 'ellipsis'> {
    const total = this.safeTotalPages;
    const current = Math.min(Math.max(1, this.page), total);

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages: Array<number | 'ellipsis'> = [1];

    if (current > 3) {
      pages.push('ellipsis');
    }

    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (current < total - 2) {
      pages.push('ellipsis');
    }

    pages.push(total);
    return pages;
  }

  goToPage(target: number): void {
    const clamped = Math.min(Math.max(1, target), this.safeTotalPages);
    if (clamped !== this.page) {
      this.pageChange.emit(clamped);
    }
  }
}
