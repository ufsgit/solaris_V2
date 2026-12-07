import { Injectable, signal } from '@angular/core';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

export interface AlertState {
  id: number;
  isOpen: boolean;
  isClosing: boolean;
  type: AlertType;
  title: string;
  message: string;
  confirmText: string;
  durationMs: number;
}

const EXIT_ANIMATION_MS = 260;

const DEFAULT_DURATIONS: Record<AlertType, number> = {
  success: 3600,
  info: 4000,
  warning: 4500,
  error: 5200,
};

const INITIAL_STATE: AlertState = {
  id: 0,
  isOpen: false,
  isClosing: false,
  type: 'info',
  title: '',
  message: '',
  confirmText: 'OK',
  durationMs: 3600,
};

@Injectable({ providedIn: 'root' })
export class AlertService {
  readonly state = signal<AlertState>(INITIAL_STATE);

  private nextId = 1;
  private resolver: (() => void) | null = null;
  private autoTimer: ReturnType<typeof setTimeout> | null = null;
  private closeTimer: ReturnType<typeof setTimeout> | null = null;
  private remainingMs = 0;
  private timerStartedAt = 0;
  private paused = false;

  show(options: {
    type: AlertType;
    title: string;
    message: string;
    confirmText?: string;
    durationMs?: number;
  }): Promise<void> {
    this.clearTimers();

    if (this.resolver) {
      this.resolver();
      this.resolver = null;
    }

    const durationMs = options.durationMs ?? DEFAULT_DURATIONS[options.type];
    const id = this.nextId++;

    this.paused = false;
    this.remainingMs = durationMs;

    this.state.set({
      id,
      isOpen: true,
      isClosing: false,
      type: options.type,
      title: options.title,
      message: options.message,
      confirmText: options.confirmText ?? 'OK',
      durationMs,
    });

    if (durationMs > 0) {
      this.startAutoTimer(durationMs);
    }

    return new Promise<void>((resolve) => {
      this.resolver = resolve;
    });
  }

  success(message: string, title = 'Success', durationMs?: number): Promise<void> {
    return this.show({ type: 'success', title, message, durationMs });
  }

  error(message: string, title = 'Error', durationMs?: number): Promise<void> {
    return this.show({ type: 'error', title, message, durationMs });
  }

  warning(message: string, title = 'Warning', durationMs?: number): Promise<void> {
    return this.show({ type: 'warning', title, message, durationMs });
  }

  info(message: string, title = 'Information', durationMs?: number): Promise<void> {
    return this.show({ type: 'info', title, message, durationMs });
  }

  pause(): void {
    const current = this.state();
    if (!current.isOpen || current.isClosing || this.paused || !this.autoTimer) {
      return;
    }
    this.paused = true;
    clearTimeout(this.autoTimer);
    this.autoTimer = null;
    const elapsed = Date.now() - this.timerStartedAt;
    this.remainingMs = Math.max(400, this.remainingMs - elapsed);
  }

  resume(): void {
    const current = this.state();
    if (!current.isOpen || current.isClosing || !this.paused || current.durationMs <= 0) {
      return;
    }
    this.paused = false;
    this.startAutoTimer(this.remainingMs);
  }

  pauseAutoClose(): void {
    this.pause();
  }

  resumeAutoClose(): void {
    this.resume();
  }

  acknowledge(): void {
    const current = this.state();
    if (!current.isOpen || current.isClosing) {
      return;
    }

    this.clearTimers();
    this.paused = false;
    this.state.update((s) => ({ ...s, isClosing: true }));

    this.closeTimer = setTimeout(() => {
      this.closeTimer = null;
      this.state.set(INITIAL_STATE);
      if (this.resolver) {
        this.resolver();
        this.resolver = null;
      }
    }, EXIT_ANIMATION_MS);
  }

  private startAutoTimer(ms: number): void {
    if (this.autoTimer) {
      clearTimeout(this.autoTimer);
    }
    this.timerStartedAt = Date.now();
    this.autoTimer = setTimeout(() => {
      this.autoTimer = null;
      this.acknowledge();
    }, ms);
  }

  private clearTimers(): void {
    if (this.autoTimer) {
      clearTimeout(this.autoTimer);
      this.autoTimer = null;
    }
    if (this.closeTimer) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }
  }
}
