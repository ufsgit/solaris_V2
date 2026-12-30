import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import Lenis from 'lenis';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
  RouterOutlet,
} from '@angular/router';
import { ThemeService } from './services/theme.service';
import { AlertModalComponent } from './shared/components/alert-modal/alert-modal.component';
import { LoginTransitionComponent } from './shared/components/login-transition/login-transition.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, AlertModalComponent, LoginTransitionComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent implements OnInit {
  // Eagerly initialize ThemeService so data-theme is applied on boot
  private readonly _themeService = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly routeNavigating = signal(false);

  constructor() {
    this.router.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        if (event instanceof NavigationStart) {
          this.routeNavigating.set(true);
        } else if (
          event instanceof NavigationEnd ||
          event instanceof NavigationCancel ||
          event instanceof NavigationError
        ) {
          setTimeout(() => this.routeNavigating.set(false), 180);
        }
      });
  }

  ngOnInit(): void {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof window === 'undefined') return;

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      prevent: (node) => this.shouldPreventLenis(node),
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    this.destroyRef.onDestroy(() => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    });
  }

  private shouldPreventLenis(node: Element | null): boolean {
    if (!node) return false;
    if (
      node.closest(
        '[data-lenis-prevent], [role="dialog"], [aria-modal="true"], .modal-backdrop, .modal-card, .modal-overlay, .overlay-backdrop, .table-scroll, .table-wrap, .lead-chat-drawer, .dropdown-menu, .dp-popover'
      )
    ) {
      return true;
    }

    let current: HTMLElement | null = node instanceof HTMLElement ? node : node.parentElement;
    while (current && current !== document.body && current !== document.documentElement) {
      const style = window.getComputedStyle(current);
      const canScrollY =
        (style.overflowY === 'auto' || style.overflowY === 'scroll' || style.overflowY === 'overlay') &&
        current.scrollHeight > current.clientHeight;
      const canScrollX =
        (style.overflowX === 'auto' || style.overflowX === 'scroll' || style.overflowX === 'overlay') &&
        current.scrollWidth > current.clientWidth;

      if (canScrollY || canScrollX) {
        return true;
      }
      current = current.parentElement;
    }

    return false;
  }
}
