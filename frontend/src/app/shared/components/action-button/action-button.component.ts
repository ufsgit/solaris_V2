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
      [ngClass]="'btn-' + variant"
      [disabled]="disabled || loading"
      [attr.aria-busy]="loading"
      (click)="handleClick($event)"
    >
      @if (loading) {
        <app-loader size="sm"></app-loader>
        <span>{{ loadingText || label }}</span>
      } @else {
        <span>{{ label }}</span>
      }
    </button>
  `,
  styles: [
    `
      .action-btn {
        width: 100%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        padding: 0.7rem 1.25rem;
        border-radius: 0.5rem;
        font-size: 0.95rem;
        font-weight: 600;
        border: none;
        cursor: pointer;
        transition: background-color 0.15s ease, opacity 0.15s ease, transform 0.05s ease;
      }

      .action-btn:active:not(:disabled) {
        transform: translateY(1px);
      }

      .action-btn:disabled {
        opacity: 0.65;
        cursor: not-allowed;
      }

      .btn-primary {
        background: var(--color-primary);
        color: var(--color-on-primary);
      }

      .btn-primary:hover:not(:disabled) {
        background: var(--color-primary-hover);
      }

      .btn-secondary {
        background: var(--color-secondary-bg);
        color: var(--color-secondary-text);
      }

      .btn-secondary:hover:not(:disabled) {
        background: var(--color-secondary-hover);
      }
    `,
  ],
})
export class ActionButtonComponent {
  @Input() label = 'Submit';
  @Input() loadingText = '';
  @Input() loading = false;
  @Input() disabled = false;
  @Input() type: 'button' | 'submit' | 'reset' = 'button';
  @Input() variant: 'primary' | 'secondary' = 'primary';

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
