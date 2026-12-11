import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { LoaderComponent } from '../loader/loader.component';

@Component({
  selector: 'app-action-button',
  standalone: true,
  imports: [CommonModule, LoaderComponent],
  template: `
    <button
      [type]="type"
      class="action-btn"
      [ngClass]="['btn-' + variant, 'btn-' + size, fullWidth ? 'btn-full' : '']"
      [disabled]="disabled || loading"
      [attr.aria-busy]="loading"
      (click)="handleClick($event)"
    >
      @if (loading) {
        <app-loader size="sm"></app-loader>
        <span>{{ loadingText || label }}</span>
      } @else {
        <ng-content></ng-content>
        @if (label) {
          <span>{{ label }}</span>
        }
      }
    </button>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        flex-shrink: 0;
      }

      .action-btn {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.45rem;
        padding: 0.48rem 1.15rem;
        border-radius: 9999px;
        font-size: 0.84rem;
        font-weight: 500;
        letter-spacing: -0.01em;
        line-height: 1.25;
        white-space: nowrap;
        flex-shrink: 0;
        border: 1px solid transparent;
        cursor: pointer;
        user-select: none;
        overflow: hidden;
        transition:
          background 0.14s ease,
          border-color 0.14s ease,
          box-shadow 0.14s ease,
          filter 0.12s ease,
          transform 0.1s ease,
          opacity 0.14s ease;
      }

      .action-btn.btn-full {
        width: 100%;
      }

      .action-btn.btn-sm {
        padding: 0.34rem 0.9rem;
        font-size: 0.78rem;
        border-radius: 9999px;
      }

      .action-btn.btn-lg {
        padding: 0.65rem 1.5rem;
        font-size: 0.92rem;
        border-radius: 9999px;
      }

      .action-btn:focus-visible {
        outline: none;
        box-shadow: 0 0 0 3.5px rgba(0, 122, 255, 0.35);
      }

      .action-btn:active:not(:disabled) {
        transform: scale(0.98);
        filter: brightness(0.93);
      }

      .action-btn:disabled {
        opacity: 0.48;
        cursor: not-allowed;
        box-shadow: none;
        transform: none;
        filter: none;
      }

      .btn-primary {
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0) 65%),
          var(--color-primary);
        color: var(--color-on-primary);
        border-color: rgba(0, 0, 0, 0.1);
        box-shadow:
          0 1px 2px rgba(0, 0, 0, 0.14),
          0 0.5px 0 rgba(0, 0, 0, 0.08),
          inset 0 1px 0 rgba(255, 255, 255, 0.3);
      }

      .btn-primary:hover:not(:disabled) {
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0.04) 65%),
          var(--color-primary-hover);
        box-shadow:
          0 1.5px 3px rgba(0, 0, 0, 0.18),
          inset 0 1px 0 rgba(255, 255, 255, 0.35);
      }

      .btn-secondary {
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.7) 0%, rgba(255, 255, 255, 0) 100%),
          var(--color-secondary-bg);
        color: var(--color-secondary-text);
        border-color: rgba(0, 0, 0, 0.12);
        box-shadow:
          0 1px 1.5px rgba(0, 0, 0, 0.06),
          inset 0 1px 0 rgba(255, 255, 255, 0.85);
      }

      .btn-secondary:hover:not(:disabled) {
        background: var(--color-secondary-hover);
        border-color: rgba(0, 0, 0, 0.18);
        box-shadow:
          0 1.5px 3px rgba(0, 0, 0, 0.08),
          inset 0 1px 0 rgba(255, 255, 255, 0.9);
      }

      .btn-outline {
        background: transparent;
        color: var(--color-primary);
        border-color: rgba(0, 122, 255, 0.35);
      }

      .btn-outline:hover:not(:disabled) {
        background: rgba(0, 122, 255, 0.08);
        border-color: var(--color-primary);
      }

      .btn-danger {
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0) 65%),
          #ff3b30;
        color: #ffffff;
        border-color: rgba(0, 0, 0, 0.1);
        box-shadow:
          0 1px 2px rgba(0, 0, 0, 0.14),
          inset 0 1px 0 rgba(255, 255, 255, 0.28);
      }

      .btn-danger:hover:not(:disabled) {
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0.04) 65%),
          #e0352b;
        box-shadow:
          0 1.5px 3px rgba(0, 0, 0, 0.18),
          inset 0 1px 0 rgba(255, 255, 255, 0.32);
      }
    `,
  ],
})
export class ActionButtonComponent {
  @Input() label = '';
  @Input() loadingText = '';
  @Input() loading = false;
  @Input() disabled = false;
  @Input() type: 'button' | 'submit' | 'reset' = 'button';
  @Input() variant: 'primary' | 'secondary' | 'outline' | 'danger' = 'primary';
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() fullWidth = true;

  @Output() pressed = new EventEmitter<MouseEvent>();

  handleClick(event: MouseEvent): void {
    if (this.loading || this.disabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    this.pressed.emit(event);
  }
}
