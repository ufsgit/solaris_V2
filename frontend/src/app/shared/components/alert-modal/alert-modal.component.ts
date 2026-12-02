import { CommonModule } from '@angular/common';
import {
  Component,
  HostListener,
  inject,
  signal,
} from '@angular/core';
import { AlertService } from '../../../services/alert.service';

@Component({
  selector: 'app-alert-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (alert.isOpen) {
      <div class="alert-region" aria-live="polite" aria-atomic="true">
        <div
          class="toast-card"
          [ngClass]="'toast-' + alert.type"
          [class.is-paused]="paused()"
          role="alertdialog"
          aria-labelledby="alert-title"
          aria-describedby="alert-message"
          (mouseenter)="onMouseEnter()"
          (mouseleave)="onMouseLeave()"
        >
          <div class="toast-icon-wrap" [ngClass]="'icon-' + alert.type">
            <span class="toast-pulse"></span>
            @switch (alert.type) {
              @case ('success') {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                  <polyline class="check-stroke" points="20 6 9 17 4 12" />
                </svg>
              }
              @case ('error') {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
              }
              @case ('warning') {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              }
              @default {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <line x1="12" y1="16" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
              }
            }
          </div>

          <div class="toast-body">
            <h2 id="alert-title" class="toast-title">{{ alert.title }}</h2>
            <p id="alert-message" class="toast-message">{{ alert.message }}</p>
          </div>

          <button
            type="button"
            class="toast-close"
            aria-label="Dismiss notification"
            (click)="confirm()"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          <div
            class="toast-progress"
            [style.animation-duration.ms]="alert.durationMs"
          ></div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .alert-region {
        position: fixed;
        top: 18px;
        right: 20px;
        z-index: 1000;
        pointer-events: none;
        max-width: calc(100vw - 32px);
      }

      .toast-card {
        position: relative;
        overflow: hidden;
        width: 356px;
        max-width: 100%;
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 14px 14px 16px;
        border-radius: 14px;
        background: var(--color-navbar-glass);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid var(--color-border);
        box-shadow:
          0 16px 38px -8px rgba(15, 23, 42, 0.16),
          0 4px 12px -2px rgba(15, 23, 42, 0.06);
        pointer-events: auto;
        animation: toastIn 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
      }

      .toast-icon-wrap {
        position: relative;
        width: 36px;
        height: 36px;
        border-radius: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        animation: iconPop 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;

        svg {
          width: 18px;
          height: 18px;
          position: relative;
          z-index: 1;
        }
      }

      .toast-pulse {
        position: absolute;
        inset: 0;
        border-radius: inherit;
        background: currentColor;
        opacity: 0;
        animation: pulseRing 0.9s ease-out 0.1s;
      }

      .check-stroke {
        stroke-dasharray: 28;
        stroke-dashoffset: 28;
        animation: drawCheck 0.45s cubic-bezier(0.22, 1, 0.36, 1) 0.12s forwards;
      }

      .icon-success {
        background: var(--color-success-soft);
        color: var(--color-success-text);
      }

      .icon-error {
        background: var(--color-error-soft);
        color: var(--color-error-text);
      }

      .icon-warning {
        background: var(--color-warning-soft);
        color: var(--color-warning-text);
      }

      .icon-info {
        background: var(--color-info-soft);
        color: var(--color-info-text);
      }

      .toast-body {
        flex: 1;
        min-width: 0;
        padding-top: 1px;
      }

      .toast-title {
        margin: 0 0 2px;
        font-size: 13.5px;
        font-weight: 700;
        letter-spacing: -0.01em;
        color: var(--color-text);
      }

      .toast-message {
        margin: 0;
        font-size: 12.5px;
        line-height: 1.4;
        color: var(--color-text-muted);
      }

      .toast-close {
        width: 26px;
        height: 26px;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: var(--color-text-faint);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: background-color 0.15s ease, color 0.15s ease;

        svg {
          width: 14px;
          height: 14px;
        }

        &:hover {
          background: var(--color-surface-muted);
          color: var(--color-text);
        }
      }

      .toast-progress {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 3px;
        transform-origin: left;
        background: var(--color-primary);
        animation-name: progressShrink;
        animation-timing-function: linear;
        animation-fill-mode: forwards;
      }

      .toast-success .toast-progress { background: var(--color-success); }
      .toast-error .toast-progress { background: var(--color-error); }
      .toast-warning .toast-progress { background: var(--color-warning); }

      .toast-card.is-paused .toast-progress {
        animation-play-state: paused;
      }

      @keyframes toastIn {
        from {
          opacity: 0;
          transform: translate3d(24px, -6px, 0) scale(0.95);
        }
        to {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
        }
      }

      @keyframes iconPop {
        0% { transform: scale(0.7); }
        65% { transform: scale(1.08); }
        100% { transform: scale(1); }
      }

      @keyframes pulseRing {
        0% { transform: scale(0.85); opacity: 0.28; }
        100% { transform: scale(1.45); opacity: 0; }
      }

      @keyframes drawCheck {
        to { stroke-dashoffset: 0; }
      }

      @keyframes progressShrink {
        from { transform: scaleX(1); }
        to { transform: scaleX(0); }
      }
    `,
  ],
})
export class AlertModalComponent {
  private readonly alertService = inject(AlertService);
  readonly paused = signal(false);

  get alert() {
    return this.alertService.state();
  }

  onMouseEnter(): void {
    this.paused.set(true);
    this.alertService.pauseAutoClose();
  }

  onMouseLeave(): void {
    this.paused.set(false);
    this.alertService.resumeAutoClose();
  }

  @HostListener('document:keydown.escape')
  @HostListener('document:keydown.enter')
  onKeyDismiss(): void {
    if (this.alert.isOpen) {
      this.confirm();
    }
  }

  confirm(): void {
    this.paused.set(false);
    this.alertService.acknowledge();
  }
}
