import { Injectable, signal } from '@angular/core';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

export interface AlertState {
  isOpen: boolean;
  type: AlertType;
  title: string;
  message: string;
  confirmText: string;
  durationMs: number;
}

const INITIAL_STATE: AlertState = {
  isOpen: false,
  type: 'info',
  title: '',
  message: '',
  confirmText: 'OK',
  durationMs: 3600,
};

@Injectable({ providedIn: 'root' })
export class AlertService {
  readonly state = signal<AlertState>(INITIAL_STATE);
  private resolver: (() => void) | null = null;
  private autoCloseTimer: ReturnType<typeof setTimeout> | null = null;
  private remainingMs = 0;
  private timerStartedAt = 0;

  show(options: {
    type: AlertType;
    title: string;
    message: string;
    confirmText?: string;
    durationMs?: number;
  }): Promise<void> {
    this.clearTimer();
    if (this.resolver) {
      this.resolver();
      this.resolver = null;
    }

    const durationMs =
      options.durationMs ?? (options.type === 'error' ? 5200 : 3600);

    this.state.set({
      isOpen: true,
      type: options.type,
      title: options.title,
      message: options.message,
      confirmText: options.confirmText ?? 'OK',
      durationMs,
    });

    this.remainingMs = durationMs;
    this.startTimer();

    return new Promise<void>((resolve) => {
      this.resolver = resolve;
    });
  }

  success(message: string, title = 'Success'): Promise<void> {
    return this.show({ type: 'success', title, message });
  }

  error(message: string, title = 'Error'): Promise<void> {
    return this.show({ type: 'error', title, message });
  }

  warning(message: string, title = 'Warning'): Promise<void> {
    return this.show({ type: 'warning', title, message });
  }

  info(message: string, title = 'Information'): Promise<void> {
    return this.show({ type: 'info', title, message });
  }

  pauseAutoClose(): void {
    if (!this.autoCloseTimer) return;
    clearTimeout(this.autoCloseTimer);
    this.autoCloseTimer = null;
    const elapsed = Date.now() - this.timerStartedAt;
    this.remainingMs = Math.max(400, this.remainingMs - elapsed);
  }

  resumeAutoClose(): void {
    if (!this.state().isOpen || this.remainingMs <= 0) return;
    this.startTimer();
  }

  acknowledge(): void {
    this.clearTimer();
    this.state.set(INITIAL_STATE);
    if (this.resolver) {
      this.resolver();
      this.resolver = null;
    }
  }

  private startTimer(): void {
    this.clearTimer();
    if (this.remainingMs <= 0) return;
    this.timerStartedAt = Date.now();
    this.autoCloseTimer = setTimeout(() => {
      this.acknowledge();
    }, this.remainingMs);
  }

  private clearTimer(): void {
    if (this.autoCloseTimer) {
      clearTimeout(this.autoCloseTimer);
      this.autoCloseTimer = null;
    }
  }
}
