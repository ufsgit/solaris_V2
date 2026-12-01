import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AlertService } from '../../services/alert.service';
import { AuthService } from '../../services/auth.service';
import { DashboardData, DashboardService, DonutSegment } from '../../services/dashboard.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit, OnDestroy {
  private readonly dashboardService = inject(DashboardService);
  private readonly authService = inject(AuthService);
  private readonly alertService = inject(AlertService);
  private readonly router = inject(Router);

  private rafId: number | null = null;

  readonly donutCircumference = 2 * Math.PI * 34;

  readonly dashboard = signal<DashboardData | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly animProgress = signal(0);
  readonly chartsAnimated = signal(false);

  readonly activeNav = signal<string>('overview');
  readonly activeTab = signal<string>('Overview');
  readonly searchQuery = signal('');
  readonly periodMenuOpen = signal(false);

  readonly userInitials = computed(() => {
    const name = this.dashboard()?.userName || this.authService.currentUser()?.username || 'U';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  });

  readonly filteredActivityItems = computed(() => {
    const items = this.dashboard()?.activityListCard.items ?? [];
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.status.toLowerCase().includes(q)
    );
  });

  readonly filteredHorizontalBars = computed(() => {
    const bars = this.dashboard()?.horizontalBars ?? [];
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return bars;
    return bars.filter(
      (b) =>
        b.label.toLowerCase().includes(q) ||
        b.chips.some((c) => c.text.toLowerCase().includes(q))
    );
  });

  readonly donutArcs = computed(() => {
    const segments: DonutSegment[] = this.dashboard()?.donutCard.segments ?? [];
    const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
    const progress = this.chartsAnimated() ? 1 : 0;
    let accumulated = 0;

    return segments.map((seg) => {
      const fraction = (seg.value / total) * progress;
      const dashLength = fraction * this.donutCircumference;
      const offset = -accumulated * this.donutCircumference;
      accumulated += seg.value / total;
      return {
        ...seg,
        dashArray: `${Math.max(0, dashLength - (progress > 0 ? 2 : 0))} ${this.donutCircumference}`,
        dashOffset: offset,
      };
    });
  });

  ngOnInit(): void {
    this.loadDashboard();
  }

  ngOnDestroy(): void {
    this.cancelAnimation();
  }

  loadDashboard(period?: string): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.chartsAnimated.set(false);
    this.animProgress.set(0);

    const user = this.authService.currentUser();
    const companyCode = this.authService.companyCode() ?? user?.companyCode;

    this.dashboardService
      .getDashboard({
        username: user?.username,
        companyCode: companyCode ?? undefined,
        period,
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data) => {
          this.dashboard.set(data);
          this.startAnimations();
        },
        error: (err) => {
          const msg =
            err?.error?.message ||
            'Could not reach the backend API (/api/dashboard). Make sure the backend server is running.';
          this.errorMessage.set(msg);
        },
      });
  }

  private startAnimations(): void {
    this.cancelAnimation();
    const duration = 950;
    const start = performance.now();

    requestAnimationFrame(() => {
      this.chartsAnimated.set(true);
    });

    const step = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      this.animProgress.set(eased);

      if (t < 1) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.rafId = null;
      }
    };

    this.rafId = requestAnimationFrame(step);
  }

  private cancelAnimation(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  formatAnimatedValue(raw: string): string {
    const match = raw.match(/^([^0-9.-]*)(-?[\d,]+(?:\.\d+)?)(.*)$/);
    if (!match) return raw;

    const [, prefix, numStr, suffix] = match;
    const hasComma = numStr.includes(',');
    const decimalPart = numStr.split('.')[1];
    const decimals = decimalPart ? decimalPart.length : 0;
    const target = parseFloat(numStr.replace(/,/g, ''));
    if (Number.isNaN(target)) return raw;

    const current = target * this.animProgress();
    const formatted = hasComma
      ? current.toLocaleString('en-US', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : current.toFixed(decimals);

    return `${prefix}${formatted}${suffix}`;
  }

  animatedInt(target: number): number {
    return Math.round(target * this.animProgress());
  }

  setActiveNav(id: string): void {
    this.activeNav.set(id);
  }

  setActiveTab(tab: string): void {
    this.activeTab.set(tab);
  }

  togglePeriodMenu(): void {
    this.periodMenuOpen.update((v) => !v);
  }

  selectPeriod(periodKey: string): void {
    this.periodMenuOpen.set(false);
    this.loadDashboard(periodKey);
  }

  buildLinePath(points: number[], width: number, height: number): string {
    if (!points.length) return '';
    const max = Math.max(...points, 100);
    const min = 0;
    const stepX = points.length > 1 ? width / (points.length - 1) : width;

    return points
      .map((val, idx) => {
        const x = +(idx * stepX).toFixed(1);
        const y = +(height - ((val - min) / (max - min)) * (height - 8) - 4).toFixed(1);
        return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ');
  }

  buildAreaPath(points: number[], width: number, height: number): string {
    const line = this.buildLinePath(points, width, height);
    if (!line) return '';
    return `${line} L ${width} ${height} L 0 ${height} Z`;
  }

  onHelpClick(): void {
    void this.alertService.info('All dashboard metrics, cards, and charts are fetched from the backend.');
  }

  onLogout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
