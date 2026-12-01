import { Injectable, signal } from '@angular/core';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

export interface AlertState {
  isOpen: boolean;
  type: AlertType;
  title: string;
  message: string;
  confirmText: string;
}

const INITIAL_STATE: AlertState = {
  isOpen: false,
  type: 'info',
  title: '',
  message: '',
  confirmText: 'OK',
};

@Injectable({ providedIn: 'root' })
export class AlertService {
  readonly state = signal<AlertState>(INITIAL_STATE);
  private resolver: (() => void) | null = null;

  show(options: {
    type: AlertType;
    title: string;
    message: string;
    confirmText?: string;
  }): Promise<void> {
    if (this.resolver) {
      this.resolver();
      this.resolver = null;
    }

    this.state.set({
      isOpen: true,
      type: options.type,
      title: options.title,
      message: options.message,
      confirmText: options.confirmText ?? 'OK',
    });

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

  acknowledge(): void {
    this.state.set(INITIAL_STATE);
    if (this.resolver) {
      this.resolver();
      this.resolver = null;
    }
  }
}
