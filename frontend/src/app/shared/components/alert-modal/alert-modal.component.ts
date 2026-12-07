import { CommonModule } from '@angular/common';
import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { AlertService } from '../../../services/alert.service';

@Component({
  selector: 'app-alert-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-viewport" aria-live="polite" aria-atomic="true">
      @for (alert of activeAlerts(); track alert.id) {
        <div
          class="toast-card"
          [ngClass]="['toast-' + alert.type, alert.isClosing ? 'is-closing' : 'is-open']"
          [class.is-paused]="paused()"
          role="alertdialog"
          aria-labelledby="alert-title"
          aria-describedby="alert-message"
          (mouseenter)="onMouseEnter()"
          (mouseleave)="onMouseLeave()"
        >
          <span class="toast-accent" aria-hidden="true"></span>

          <div class="toast-icon" [ngClass]="'icon-' + alert.type" aria-hidden="true">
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
            (click)="dismiss()"
            aria-label="Dismiss notification"
            title="Dismiss"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          @if (alert.durationMs > 0) {
            <div class="toast-progress-track" aria-hidden="true">
              <div
                class="toast-progress-bar"
                [style.animation-duration.ms]="alert.durationMs"
              ></div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-viewport {
        position: fixed;
        top: 18px;
        right: 18px;
        z-index: 2000;
        pointer-events: none;
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-width: calc(100vw - 36px);
      }

      .toast-card {
        --toast-color: var(--color-primary, #2563eb);
        --toast-bg-tint: var(--color-info-soft, #dbeafe);
        --toast-ring: rgba(37, 99, 235, 0.16);

        position: relative;
        width: 360px;
        max-width: 100%;
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 13px 14px 16px 18px;
        border-radius: 15px;
        background: var(--color-navbar-glass, rgba(255, 255, 255, 0.96));
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid var(--color-border, rgba(226, 232, 240, 0.95));
        box-shadow:
          0 16px 38px -8px rgba(15, 23, 42, 0.16),
          0 4px 12px var(--toast-ring);
        overflow: hidden;
        pointer-events: auto;
        transform-origin: top right;
      }

      .toast-card.is-open {
        animation: toastEnter 0.36s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }

      .toast-card.is-closing {
        animation: toastExit 0.25s cubic-bezier(0.4, 0, 1, 1) forwards;
      }

      .toast-card.is-paused .toast-progress-bar {
        animation-play-state: paused;
      }

      .toast-success {
        --toast-color: var(--color-success, #16a34a);
        --toast-bg-tint: var(--color-success-soft, #dcfce7);
        --toast-ring: rgba(16, 185, 129, 0.16);
      }

      .toast-error {
        --toast-color: var(--color-error, #dc2626);
        --toast-bg-tint: var(--color-error-soft, #fee2e2);
        --toast-ring: rgba(239, 68, 68, 0.16);
      }

      .toast-warning {
        --toast-color: var(--color-warning, #d97706);
        --toast-bg-tint: var(--color-warning-soft, #fef3c7);
        --toast-ring: rgba(245, 158, 11, 0.16);
      }

      .toast-info {
        --toast-color: var(--color-primary, #2563eb);
        --toast-bg-tint: var(--color-info-soft, #dbeafe);
        --toast-ring: rgba(37, 99, 235, 0.16);
      }

      .toast-accent {
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 4px;
        background: var(--toast-color);
      }

      .toast-icon {
        position: relative;
        width: 34px;
        height: 34px;
        border-radius: 11px;
        background: var(--toast-bg-tint);
        color: var(--toast-color);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        animation: toastIconPop 0.42s cubic-bezier(0.34, 1.56, 0.64, 1) 0.08s both;
      }

      .toast-icon svg {
        width: 18px;
        height: 18px;
        position: relative;
        z-index: 1;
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

      .toast-body {
        flex: 1;
        min-width: 0;
        padding-top: 1px;
      }

      .toast-title {
        margin: 0 0 3px;
        font-size: 13.5px;
        font-weight: 700;
        letter-spacing: -0.01em;
        color: var(--color-text, #0f172a);
        line-height: 1.25;
      }

      .toast-message {
        margin: 0;
        font-size: 12.5px;
        line-height: 1.42;
        color: var(--color-text-muted, #475569);
        word-break: break-word;
      }

      .toast-close {
        width: 26px;
        height: 26px;
        border-radius: 8px;
        border: none;
        background: transparent;
        color: var(--color-text-faint, #94a3b8);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: background-color 0.15s ease, color 0.15s ease;
      }

      .toast-close:hover {
        background: var(--color-surface-muted, #f1f5f9);
        color: var(--color-text, #0f172a);
      }

      .toast-close svg {
        width: 14px;
        height: 14px;
      }

      .toast-progress-track {
        position: absolute;
        left: 4px;
        right: 0;
        bottom: 0;
        height: 3px;
        background: rgba(226, 232, 240, 0.45);
      }

      .toast-progress-bar {
        height: 100%;
        width: 100%;
        background: var(--toast-color);
        transform-origin: left;
        animation-name: toastCountdown;
        animation-timing-function: linear;
        animation-fill-mode: forwards;
      }

      @keyframes toastEnter {
        0% {
          opacity: 0;
          transform: translate3d(28px, -10px, 0) scale(0.94);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
        }
      }

      @keyframes toastExit {
        0% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
        }
        100% {
          opacity: 0;
          transform: translate3d(32px, -6px, 0) scale(0.95);
        }
      }

      @keyframes toastIconPop {
        0% {
          opacity: 0;
          transform: scale(0.6);
        }
        100% {
          opacity: 1;
          transform: scale(1);
        }
      }

      @keyframes pulseRing {
        0% {
          transform: scale(0.85);
          opacity: 0.28;
        }
        100% {
          transform: scale(1.45);
          opacity: 0;
        }
      }

      @keyframes drawCheck {
        to {
          stroke-dashoffset: 0;
        }
      }

      @keyframes toastCountdown {
        from {
          transform: scaleX(1);
        }
        to {
          transform: scaleX(0);
        }
      }

      @media (max-width: 520px) {
        .toast-viewport {
          top: 12px;
          right: 12px;
          left: 12px;
        }
        .toast-card {
          width: 100%;
        }
      }
    `,
  ],
})
export class AlertModalComponent {
  private readonly alertService = inject(AlertService);
  readonly paused = signal(false);

  readonly activeAlerts = computed(() => {
    const current = this.alertService.state();
    return current.isOpen ? [current] : [];
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.alertService.state().isOpen) {
      this.dismiss();
    }
  }

  onMouseEnter(): void {
    this.paused.set(true);
    this.alertService.pause();
  }

  onMouseLeave(): void {
    this.paused.set(false);
    this.alertService.resume();
  }

  dismiss(): void {
    this.paused.set(false);
    this.alertService.acknowledge();
  }
}
