import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-skeleton-loader',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="sk-group" [attr.aria-busy]="true" aria-label="Loading content">
      @for (row of rowArray; track $index) {
        <div class="sk-row">
          <div class="sk-avatar sk-shimmer"></div>
          <div class="sk-lines">
            <div class="sk-line sk-line-lg sk-shimmer"></div>
            <div class="sk-line sk-line-sm sk-shimmer"></div>
          </div>
          <div class="sk-pill sk-shimmer"></div>
          <div class="sk-pill sk-shimmer"></div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .sk-group {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px 16px;
      }

      .sk-row {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 12px 16px;
        border-radius: 18px;
        background: rgba(255, 255, 255, 0.72);
        border: 1px solid rgba(143, 184, 255, 0.16);
      }

      :host-context(.dark) .sk-row,
      :host-context([data-theme='dark']) .sk-row,
      :host-context(body.dark-mode) .sk-row {
        background: rgba(25, 35, 58, 0.72);
      }

      .sk-avatar {
        width: 36px;
        height: 36px;
        border-radius: 12px;
        flex-shrink: 0;
      }

      .sk-lines {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .sk-line {
        height: 10px;
        border-radius: 999px;
      }

      .sk-line-lg {
        width: 42%;
      }

      .sk-line-sm {
        width: 26%;
      }

      .sk-pill {
        width: 72px;
        height: 24px;
        border-radius: 999px;
        flex-shrink: 0;
      }

      .sk-shimmer {
        background: linear-gradient(
          90deg,
          rgba(143, 184, 255, 0.12) 25%,
          rgba(143, 184, 255, 0.26) 50%,
          rgba(143, 184, 255, 0.12) 75%
        );
        background-size: 200% 100%;
        animation: skShimmer 1.5s infinite ease-in-out;
      }

      @keyframes skShimmer {
        0% {
          background-position: 200% 0;
        }
        100% {
          background-position: -200% 0;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .sk-shimmer {
          animation: none;
        }
      }
    `,
  ],
})
export class SkeletonLoaderComponent {
  @Input() rows = 5;

  get rowArray(): number[] {
    return Array.from({ length: this.rows }, (_, i) => i);
  }
}
