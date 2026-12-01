import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-loader',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="loader-wrapper"
      [class.loader-overlay]="overlay"
      [class.loader-inline]="!overlay"
      role="status"
      aria-live="polite"
    >
      <span class="spinner" [ngClass]="'spinner-' + size" aria-hidden="true"></span>
      @if (label) {
        <span class="loader-label">{{ label }}</span>
      }
    </div>
  `,
  styles: [
    `
      .loader-wrapper {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
      }

      .loader-overlay {
        position: absolute;
        inset: 0;
        background: var(--color-overlay);
        backdrop-filter: blur(2px);
        z-index: 20;
        flex-direction: column;
        border-radius: inherit;
      }

      .spinner {
        display: inline-block;
        border-radius: 50%;
        border-style: solid;
        border-color: currentColor;
        border-top-color: transparent;
        animation: spin 0.7s linear infinite;
      }

      .spinner-sm {
        width: 1rem;
        height: 1rem;
        border-width: 2px;
      }

      .spinner-md {
        width: 1.75rem;
        height: 1.75rem;
        border-width: 2.5px;
        color: var(--color-primary);
      }

      .spinner-lg {
        width: 2.5rem;
        height: 2.5rem;
        border-width: 3px;
        color: var(--color-primary);
      }

      .loader-label {
        font-size: 0.875rem;
        color: var(--color-text-subtle);
        font-weight: 500;
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
    `,
  ],
})
export class LoaderComponent {
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() overlay = false;
  @Input() label = '';
}
