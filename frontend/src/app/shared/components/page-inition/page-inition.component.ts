import { CommonModule } from '@angular/common';
import { AfterViewChecked, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import gsap from 'gsap';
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
          <div class="pi-rows-pills" role="group" aria-label="Rows per page">
            <span class="pi-rows-label">Rows</span>
            @for (size of pageSizeOptions; track size) {
              <button
                type="button"
                class="pi-row-chip"
                [class.active]="limit === size"
                (click)="pageSizeChange.emit(size)"
              >
                {{ size }}
              </button>
            }
          </div>
        }
      </div>

      <!-- Right: Minimalist 2026 Stepper + Interactive Dots -->
      <div class="pi-stepper">
        <button
          type="button"
          class="pi-step-btn"
          aria-label="Previous page"
          [disabled]="page <= 1"
          (click)="goToPage(page - 1)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>

        <div class="pi-stepper-center">
          <span class="pi-stepper-text">Page <strong>{{ page }}</strong> / {{ safeTotalPages }}</span>
          <div class="pi-dots">
            @for (item of visiblePages; track $index) {
              @if (item !== 'ellipsis') {
                <button
                  type="button"
                  class="pi-dot-btn"
                  [class.is-active]="item === page"
                  [attr.aria-label]="'Page ' + item"
                  [attr.aria-current]="item === page ? 'page' : null"
                  (click)="goToPage(item)"
                ></button>
              }
            }
          </div>
        </div>

        <button
          type="button"
          class="pi-step-btn"
          aria-label="Next page"
          [disabled]="page >= safeTotalPages"
          (click)="goToPage(page + 1)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6"></polyline>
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
        padding: 0.5rem 1rem;
        border-top: none;
        background: transparent;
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
        padding: 0.35rem 0.85rem;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.72);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid rgba(143, 184, 255, 0.32);
        box-shadow: 0 8px 24px -6px rgba(100, 140, 220, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.7);
      }

      :host-context(.dark) .pi-summary-pill,
      :host-context([data-theme="dark"]) .pi-summary-pill,
      :host-context(body.dark-mode) .pi-summary-pill {
        background: rgba(20, 28, 48, 0.72);
        border-color: rgba(143, 184, 255, 0.2);
        box-shadow: 0 8px 24px -6px rgba(4, 8, 20, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.08);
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
      .pi-rows-pills {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 3px 6px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.72);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid rgba(143, 184, 255, 0.32);
        box-shadow: 0 8px 24px -6px rgba(100, 140, 220, 0.14);
      }

      .pi-rows-label {
        font-size: 11.5px;
        font-weight: 600;
        color: var(--color-text-muted, #8A94B3);
        padding: 0 6px 0 4px;
      }

      .pi-row-chip {
        border: none;
        background: transparent;
        color: var(--color-text-muted, #8A94B3);
        font-size: 11.5px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        padding: 3px 8px;
        border-radius: 999px;
        cursor: pointer;
        transition: background-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
      }

      .pi-row-chip:hover:not(.active) {
        background: rgba(143, 184, 255, 0.16);
        color: var(--color-text, #2B3350);
      }

      .pi-row-chip.active {
        background: linear-gradient(135deg, #8FB8FF, #A9C7FF);
        color: #ffffff;
        box-shadow: 0 3px 10px rgba(143, 184, 255, 0.45);
      }

      :host-context(.dark) .pi-rows-pills,
      :host-context([data-theme="dark"]) .pi-rows-pills,
      :host-context(body.dark-mode) .pi-rows-pills {
        background: rgba(20, 28, 48, 0.72);
        border-color: rgba(143, 184, 255, 0.2);
      }

      .pi-nav {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 8px;
        border-radius: 16px;
        background: rgba(255, 255, 255, 0.85);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1px solid rgba(43, 51, 80, 0.08);
        box-shadow: 0 10px 30px -8px rgba(43, 51, 80, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.9);
      }

      :host-context(.dark) .pi-nav,
      :host-context([data-theme="dark"]) .pi-nav,
      :host-context(body.dark-mode) .pi-nav {
        background: rgba(18, 25, 44, 0.85);
        border-color: rgba(143, 184, 255, 0.16);
        box-shadow: 0 10px 30px -8px rgba(0, 0, 0, 0.55);
      }

      .pi-page-btn {
        border-radius: 10px !important;
        min-width: 30px;
        height: 30px;
        font-weight: 600;
        transition: transform 0.18s ease, background-color 0.18s ease !important;
      }

      .pi-page-btn.is-active {
        background: #2B3350 !important;
        color: #ffffff !important;
        box-shadow: 0 4px 12px rgba(43, 51, 80, 0.28) !important;
        border-color: transparent !important;
      }

      :host-context(.dark) .pi-page-btn.is-active,
      :host-context([data-theme="dark"]) .pi-page-btn.is-active,
      :host-context(body.dark-mode) .pi-page-btn.is-active {
        background: #8FB8FF !important;
        color: #0E1424 !important;
        box-shadow: 0 4px 14px rgba(143, 184, 255, 0.45) !important;
      }
      .pi-stepper {
        display: inline-flex;
        align-items: center;
        gap: 10px;
      }

      .pi-step-btn {
        width: 34px;
        height: 34px;
        border-radius: 999px;
        border: 1px solid rgba(143, 184, 255, 0.32);
        background: rgba(255, 255, 255, 0.78);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        color: var(--color-text, #2B3350);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        box-shadow: 0 6px 16px -4px rgba(100, 140, 220, 0.18);
        transition: transform 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
      }

      .pi-step-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        background: linear-gradient(135deg, #8FB8FF, #A9C7FF);
        color: #ffffff;
        border-color: transparent;
        box-shadow: 0 6px 18px rgba(143, 184, 255, 0.5);
      }

      .pi-step-btn:disabled {
        opacity: 0.38;
        cursor: not-allowed;
      }

      .pi-step-btn svg {
        width: 15px;
        height: 15px;
      }

      .pi-stepper-center {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 6px 14px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.78);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border: 1px solid rgba(143, 184, 255, 0.3);
        box-shadow: 0 6px 16px -4px rgba(100, 140, 220, 0.14);
      }

      .pi-stepper-text {
        font-size: 12px;
        font-weight: 500;
        color: var(--color-text-muted, #8A94B3);
        font-variant-numeric: tabular-nums;
      }

      .pi-stepper-text strong {
        color: var(--color-text, #2B3350);
        font-weight: 700;
      }

      .pi-dots {
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }

      .pi-dot-btn {
        width: 7px;
        height: 7px;
        padding: 0;
        border: none;
        border-radius: 999px;
        background: rgba(138, 148, 179, 0.35);
        cursor: pointer;
        transition: width 0.25s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease, box-shadow 0.2s ease;
      }

      .pi-dot-btn.is-active {
        width: 22px;
        background: linear-gradient(135deg, #8FB8FF, #A9C7FF);
        box-shadow: 0 0 10px rgba(143, 184, 255, 0.65);
      }

      :host-context(.dark) .pi-step-btn,
      :host-context([data-theme="dark"]) .pi-step-btn,
      :host-context(body.dark-mode) .pi-step-btn,
      :host-context(.dark) .pi-stepper-center,
      :host-context([data-theme="dark"]) .pi-stepper-center,
      :host-context(body.dark-mode) .pi-stepper-center {
        background: rgba(20, 28, 48, 0.78);
        border-color: rgba(143, 184, 255, 0.2);
        color: #E8EEFF;
      }
    `,
  ],
})
export class PageInitionComponent implements AfterViewChecked {
  @ViewChild('piRoot') piRoot?: ElementRef<HTMLElement>;
  private lastAnimatedPage?: number;

  constructor(private readonly el: ElementRef<HTMLElement>) {}

  ngAfterViewChecked(): void {
    if (this.lastAnimatedPage === this.page) return;
    this.lastAnimatedPage = this.page;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const activeBtn = this.el.nativeElement.querySelector('.pi-page-btn.is-active, .active-page');
    if (activeBtn) {
      gsap.fromTo(
        activeBtn,
        { scale: 0.8 },
        { scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.55)' }
      );
    }
  }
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
