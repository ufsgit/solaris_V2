import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  ViewChild,
  effect,
  inject,
} from '@angular/core';
import { AlertService } from '../../../services/alert.service';

@Component({
  selector: 'app-alert-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (alert.isOpen) {
      <div
        class="alert-backdrop"
        (click)="onBackdropClick()"
        role="presentation"
      >
        <div
          class="alert-dialog"
          [ngClass]="'alert-' + alert.type"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="alert-title"
          aria-describedby="alert-message"
          (click)="$event.stopPropagation()"
        >
          <div class="alert-header">
            <span class="alert-badge" [ngClass]="'badge-' + alert.type">
              @switch (alert.type) {
                @case ('success') { ✓ }
                @case ('error') { ! }
                @case ('warning') { ⚠ }
                @default { i }
              }
            </span>
            <h2 id="alert-title" class="alert-title">{{ alert.title }}</h2>
          </div>

          <p id="alert-message" class="alert-message">{{ alert.message }}</p>

          <div class="alert-actions">
            <button
              #okButton
              type="button"
              class="ok-btn"
              [ngClass]="'ok-' + alert.type"
              (click)="confirm()"
            >
              {{ alert.confirmText }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .alert-backdrop {
        position: fixed;
        inset: 0;
        background: transparent;
        display: flex;
        align-items: flex-start;
        justify-content: flex-end;
        padding: 1.25rem;
        pointer-events: none;
        z-index: 1000;
      }

      .alert-dialog {
        width: 100%;
        max-width: 300px;
        background: var(--color-surface);
        border-radius: var(--radius-md);
        padding: 0.75rem 0.95rem;
        box-shadow: var(--shadow-modal);
        border-top: 3px solid var(--color-primary);
        pointer-events: auto;
        animation: alertSlideIn 0.22s ease-out;
      }

      @keyframes alertSlideIn {
        from {
          opacity: 0;
          transform: translateX(16px);
        }
        to {
          opacity: 1;
          transform: translateX(0);
        }
      }

      .alert-success {
        border-top-color: var(--color-success);
      }

      .alert-error {
        border-top-color: var(--color-error);
      }

      .alert-warning {
        border-top-color: var(--color-warning);
      }

      .alert-header {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin-bottom: 0.35rem;
      }

      .alert-badge {
        width: 1.5rem;
        height: 1.5rem;
        border-radius: var(--radius-pill);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-weight: 700;
        font-size: 0.8rem;
        flex-shrink: 0;
      }

      .badge-success {
        background: var(--color-success-soft);
        color: var(--color-success-text);
      }

      .badge-error {
        background: var(--color-error-soft);
        color: var(--color-error-text);
      }

      .badge-warning {
        background: var(--color-warning-soft);
        color: var(--color-warning-text);
      }

      .badge-info {
        background: var(--color-info-soft);
        color: var(--color-info-text);
      }

      .alert-title {
        margin: 0;
        font-size: 0.95rem;
        font-weight: 700;
        color: var(--color-text);
      }

      .alert-message {
        margin: 0 0 0.65rem;
        color: var(--color-text-subtle);
        font-size: 0.85rem;
        line-height: 1.35;
      }

      .alert-actions {
        display: flex;
        justify-content: flex-end;
      }

      .ok-btn {
        min-width: 64px;
        padding: 0.35rem 0.85rem;
        border: none;
        border-radius: var(--radius-sm);
        font-size: 0.82rem;
        font-weight: 600;
        color: var(--color-on-primary);
        background: var(--color-primary);
        cursor: pointer;
      }

      .ok-btn:focus-visible {
        outline: 3px solid var(--color-primary-ring);
        outline-offset: 2px;
      }

      .ok-success {
        background: var(--color-success);
      }

      .ok-error {
        background: var(--color-error);
      }

      .ok-warning {
        background: var(--color-warning);
      }
    `,
  ],
})
export class AlertModalComponent {
  private readonly alertService = inject(AlertService);

  @ViewChild('okButton') okButton?: ElementRef<HTMLButtonElement>;

  get alert() {
    return this.alertService.state();
  }

  constructor() {
    effect(() => {
      if (this.alertService.state().isOpen) {
        setTimeout(() => {
          this.okButton?.nativeElement.focus();
        }, 0);
      }
    });
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: KeyboardEvent): void {
    const current = this.alertService.state();
    if (!current.isOpen) {
      return;
    }
    if (current.type === 'error') {
      event.preventDefault();
      this.okButton?.nativeElement.focus();
      return;
    }
    this.confirm();
  }

  onBackdropClick(): void {
    const current = this.alertService.state();
    if (current.type === 'error') {
      this.okButton?.nativeElement.focus();
      return;
    }
    this.confirm();
  }

  confirm(): void {
    this.alertService.acknowledge();
  }
}
