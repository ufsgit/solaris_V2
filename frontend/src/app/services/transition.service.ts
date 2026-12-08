import { Injectable, computed, signal } from '@angular/core';
import { TRANSITION_TIMINGS } from '../../../centralized/transition.config';

export type TransitionPhase = 'idle' | 'splash' | 'revealing';

export interface TransitionOrigin {
  x: number;
  y: number;
}

@Injectable({ providedIn: 'root' })
export class TransitionService {
  readonly phase = signal<TransitionPhase>('idle');
  readonly origin = signal<TransitionOrigin | null>(null);
  readonly isActive = computed(() => this.phase() !== 'idle');
  readonly isRevealing = computed(() => this.phase() === 'revealing');

  private splashTimer: ReturnType<typeof setTimeout> | null = null;
  private revealTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Expands the branded splash curtain from `origin` (e.g. the Login button),
   * then invokes `onNavigate` to route to the dashboard and begin the reveal.
   */
  startLoginToDashboard(onNavigate: () => void, origin?: TransitionOrigin): void {
    this.clearTimers();
    this.origin.set(origin ?? null);
    this.phase.set('splash');

    this.splashTimer = setTimeout(() => {
      this.phase.set('revealing');
      onNavigate();

      this.revealTimer = setTimeout(() => {
        this.phase.set('idle');
        this.origin.set(null);
      }, TRANSITION_TIMINGS.revealWindowMs);
    }, TRANSITION_TIMINGS.splashHoldMs);
  }

  completeReveal(): void {
    this.clearTimers();
    this.phase.set('idle');
  }

  private clearTimers(): void {
    if (this.splashTimer !== null) {
      clearTimeout(this.splashTimer);
      this.splashTimer = null;
    }
    if (this.revealTimer !== null) {
      clearTimeout(this.revealTimer);
      this.revealTimer = null;
    }
  }
}
