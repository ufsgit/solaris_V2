import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  AppNavItem,
  AppNavbarComponent,
} from '../../../../centralized/app-navbar.component';
import {
  DashboardPeriod,
  DashboardService,
  DashboardStatusItem,
  DashboardSummary,
  DashboardTimelinePoint,
} from '../../services/dashboard.service';

type SidebarSection = 'overview' | 'statuses' | 'followups';

interface AnimatedKpis {
  totalLeads: number;
  activeLeads: number;
  wonLeads: number;
  lostLeads: number;
  winRate: number;
  totalFollowups: number;
  todayFollowups: number;
  overdueLeads: number;
  activeStatuses: number;
  totalStatusTypes: number;
  totalViewTypes: number;
  remindersSent: number;
}

interface DonutSlice {
  label: string;
  count: number;
  color: string;
  percent: number;
  dashArray: string;
  dashOffset: number;
}

interface ChartSeriesPaths {
  maxVal: number;
  midVal: number;
  leadsLine: string;
  leadsArea: string;
  followupsLine: string;
  followupsArea: string;
  wonLine: string;
  wonArea: string;
  lostLine: string;
  lostArea: string;
  points: Array<{
    x: number;
    leadsY: number;
    followupsY: number;
    wonY: number;
    lostY: number;
    data: DashboardTimelinePoint;
  }>;
}

const CHART_PALETTE = [
  'var(--chart-color-1)',
  'var(--chart-color-2)',
  'var(--chart-color-3)',
  'var(--chart-color-4)',
  'var(--chart-color-5)',
  'var(--chart-color-6)',
];

const ZERO_KPIS: AnimatedKpis = {
  totalLeads: 0,
  activeLeads: 0,
  wonLeads: 0,
  lostLeads: 0,
  winRate: 0,
  totalFollowups: 0,
  todayFollowups: 0,
  overdueLeads: 0,
  activeStatuses: 0,
  totalStatusTypes: 0,
  totalViewTypes: 0,
  remindersSent: 0,
};

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, AppNavbarComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);

  readonly navItems: AppNavItem[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'statuses', label: 'Status & Types' },
    { id: 'followups', label: 'Follow-ups' },
    { id: 'companies', label: 'Companies', route: '/companies' },
  ];

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly summary = signal<DashboardSummary | null>(null);
  readonly animKpis = signal<AnimatedKpis>({ ...ZERO_KPIS });

  readonly activeSection = signal<SidebarSection>('overview');
  readonly period = signal<DashboardPeriod>('30d');
  readonly selectedViewInId = signal<number | null>(null);
  readonly periodMenuOpen = signal(false);
  readonly hoveredPointIndex = signal<number | null>(null);
  readonly hoveredSliceIndex = signal<number | null>(null);
  readonly chartVersion = signal(0);

  searchQuery = '';
  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  private rafId: number | null = null;

  readonly periodOptions: Array<{ value: DashboardPeriod; label: string }> = [
    { value: '7d', label: 'Last 7 Days' },
    { value: '30d', label: 'Last 30 Days' },
    { value: '90d', label: 'Last 90 Days' },
    { value: 'all', label: 'All Time' },
  ];

  readonly periodLabel = computed(() => {
    const found = this.periodOptions.find((p) => p.value === this.period());
    return found ? found.label : 'Last 30 Days';
  });

  readonly donutSlices = computed<DonutSlice[]>(() => {
    const data = this.summary();
    if (!data) return [];

    const nonZero = data.statuses.filter((s) => s.leadCount > 0);
    const source = nonZero.length > 0 ? nonZero.slice(0, 6) : data.statuses.slice(0, 5);
    const total = source.reduce((acc, s) => acc + s.leadCount, 0);
    const circumference = 2 * Math.PI * 49; // r = 49

    const uniqueColors = new Set(source.map((s) => (s.color || '').toLowerCase()));
    const usePaletteFallback = uniqueColors.size <= 1;

    if (total === 0) {
      return source.map((s, idx) => ({
        label: s.statusName,
        count: 0,
        color: usePaletteFallback
          ? CHART_PALETTE[idx % CHART_PALETTE.length]
          : s.color || CHART_PALETTE[idx % CHART_PALETTE.length],
        percent: 0,
        dashArray: `0 ${circumference.toFixed(2)}`,
        dashOffset: 0,
      }));
    }

    let offset = 0;
    return source.map((s, idx) => {
      const pct = (s.leadCount / total) * 100;
      const segLen = (s.leadCount / total) * circumference;
      const color = usePaletteFallback
        ? CHART_PALETTE[idx % CHART_PALETTE.length]
        : s.color || CHART_PALETTE[idx % CHART_PALETTE.length];
      const slice: DonutSlice = {
        label: s.statusName,
        count: s.leadCount,
        color,
        percent: Math.round(pct),
        dashArray: `${segLen.toFixed(2)} ${(circumference - segLen).toFixed(2)}`,
        dashOffset: -offset,
      };
      offset += segLen;
      return slice;
    });
  });

  readonly chartPaths = computed<ChartSeriesPaths>(() => {
    const timeline = this.summary()?.timeline ?? [];
    return this.buildChartPaths(timeline, 320, 110);
  });

  readonly areaPaths = computed<ChartSeriesPaths>(() => {
    const timeline = this.summary()?.timeline ?? [];
    return this.buildChartPaths(timeline, 360, 115);
  });

  readonly xAxisLabels = computed(() => {
    const timeline = this.summary()?.timeline ?? [];
    if (timeline.length <= 6) {
      return timeline.map((t) => t.label);
    }
    const step = Math.max(1, Math.floor((timeline.length - 1) / 5));
    const labels: string[] = [];
    for (let i = 0; i < timeline.length; i += step) {
      labels.push(timeline[i].label);
    }
    if (labels[labels.length - 1] !== timeline[timeline.length - 1].label) {
      labels[labels.length - 1] = timeline[timeline.length - 1].label;
    }
    return labels;
  });

  readonly maxStatusLeads = computed(() => {
    const list = this.summary()?.statuses ?? [];
    return Math.max(1, ...list.map((s) => s.leadCount));
  });

  readonly maxBranchLeads = computed(() => {
    const list = this.summary()?.branches ?? [];
    return Math.max(1, ...list.map((b) => b.leadCount));
  });

  readonly maxTypeLeads = computed(() => {
    const list = this.summary()?.statusTypes ?? [];
    return Math.max(1, ...list.map((t) => t.leadCount + t.statusCount));
  });

  readonly topStatuses = computed<DashboardStatusItem[]>(() => {
    return (this.summary()?.statuses ?? []).slice(0, 4);
  });

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      if (this.searchTimer) clearTimeout(this.searchTimer);
      if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    });
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading.set(true);
    this.error.set(null);

    this.dashboardService
      .getSummary({
        period: this.period(),
        search: this.searchQuery,
        viewInId: this.selectedViewInId(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data) => {
          this.summary.set(data);
          this.chartVersion.update((v) => v + 1);
          this.animateKpis(data);
        },
        error: (err) => {
          this.error.set(
            err?.error?.message || 'Unable to load dashboard metrics from the server.'
          );
        },
      });
  }

  setSection(section: SidebarSection): void {
    this.activeSection.set(section);
  }

  onNavSelect(item: AppNavItem): void {
    if (item.id === 'overview' || item.id === 'statuses' || item.id === 'followups') {
      this.activeSection.set(item.id);
    }
  }

  selectPeriod(p: DashboardPeriod): void {
    this.periodMenuOpen.set(false);
    if (this.period() === p) return;
    this.period.set(p);
    this.loadDashboard();
  }

  selectViewType(viewInId: number | null): void {
    if (this.selectedViewInId() === viewInId) return;
    this.selectedViewInId.set(viewInId);
    this.loadDashboard();
  }

  onSearchChange(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.loadDashboard();
    }, 350);
  }

  togglePeriodMenu(): void {
    this.periodMenuOpen.update((open) => !open);
  }

  barPercent(value: number, max: number): number {
    if (max <= 0 || value <= 0) return 6;
    return Math.max(8, Math.min(100, Math.round((value / max) * 100)));
  }

  paletteColor(index: number, dbColor?: string | null): string {
    const c = (dbColor || '').trim().toLowerCase();
    if (!c || c === '#000000' || c === '#000' || c === '#3b82f6') {
      return CHART_PALETTE[index % CHART_PALETTE.length];
    }
    return dbColor!;
  }

  private animateKpis(data: DashboardSummary): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }

    const start = { ...this.animKpis() };
    const target: AnimatedKpis = {
      totalLeads: data.kpis.totalLeads,
      activeLeads: data.kpis.activeLeads,
      wonLeads: data.kpis.wonLeads,
      lostLeads: data.kpis.lostLeads,
      winRate: data.kpis.winRate,
      totalFollowups: data.kpis.totalFollowups,
      todayFollowups: data.kpis.todayFollowups,
      overdueLeads: data.kpis.overdueLeads,
      activeStatuses: data.kpis.activeStatuses,
      totalStatusTypes: data.kpis.totalStatusTypes,
      totalViewTypes: data.kpis.totalViewTypes,
      remindersSent: data.kpis.remindersSent,
    };

    const duration = 680;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);

      const lerp = (a: number, b: number) => Math.round(a + (b - a) * eased);

      this.animKpis.set({
        totalLeads: lerp(start.totalLeads, target.totalLeads),
        activeLeads: lerp(start.activeLeads, target.activeLeads),
        wonLeads: lerp(start.wonLeads, target.wonLeads),
        lostLeads: lerp(start.lostLeads, target.lostLeads),
        winRate: lerp(start.winRate, target.winRate),
        totalFollowups: lerp(start.totalFollowups, target.totalFollowups),
        todayFollowups: lerp(start.todayFollowups, target.todayFollowups),
        overdueLeads: lerp(start.overdueLeads, target.overdueLeads),
        activeStatuses: lerp(start.activeStatuses, target.activeStatuses),
        totalStatusTypes: lerp(start.totalStatusTypes, target.totalStatusTypes),
        totalViewTypes: lerp(start.totalViewTypes, target.totalViewTypes),
        remindersSent: lerp(start.remindersSent, target.remindersSent),
      });

      if (t < 1) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.rafId = null;
      }
    };

    this.rafId = requestAnimationFrame(step);
  }

  private buildChartPaths(
    timeline: DashboardTimelinePoint[],
    width: number,
    height: number
  ): ChartSeriesPaths {
    const padLeft = 24;
    const padRight = 8;
    const padTop = 10;
    const padBottom = 8;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;
    const baseY = padTop + innerH;

    if (timeline.length === 0) {
      const flat = `M ${padLeft} ${baseY} L ${width - padRight} ${baseY}`;
      const flatArea = `${flat} L ${width - padRight} ${baseY} L ${padLeft} ${baseY} Z`;
      return {
        maxVal: 0,
        midVal: 0,
        leadsLine: flat,
        leadsArea: flatArea,
        followupsLine: flat,
        followupsArea: flatArea,
        wonLine: flat,
        wonArea: flatArea,
        lostLine: flat,
        lostArea: flatArea,
        points: [],
      };
    }

    const rawMax = Math.max(
      1,
      ...timeline.flatMap((p) => [p.leads, p.followups, p.won, p.lost])
    );
    const maxVal = rawMax <= 4 ? rawMax : Math.ceil(rawMax / 2) * 2;
    const midVal = Math.round(maxVal / 2);

    const pts = timeline.map((d, i) => {
      const x =
        timeline.length === 1
          ? padLeft + innerW / 2
          : padLeft + (i / (timeline.length - 1)) * innerW;
      const yFor = (v: number) => baseY - (v / maxVal) * innerH;
      return {
        x,
        leadsY: yFor(d.leads),
        followupsY: yFor(d.followups),
        wonY: yFor(d.won),
        lostY: yFor(d.lost),
        data: d,
      };
    });

    const toSmooth = (coords: Array<{ x: number; y: number }>) => {
      if (coords.length === 1) {
        return `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)} L ${(coords[0].x + 1).toFixed(1)} ${coords[0].y.toFixed(1)}`;
      }
      let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
      for (let i = 0; i < coords.length - 1; i++) {
        const p0 = coords[i];
        const p1 = coords[i + 1];
        const cx = ((p0.x + p1.x) / 2).toFixed(1);
        d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
      }
      return d;
    };

    const toArea = (line: string, coords: Array<{ x: number; y: number }>) => {
      const firstX = coords[0].x.toFixed(1);
      const lastX = coords[coords.length - 1].x.toFixed(1);
      return `${line} L ${lastX} ${baseY.toFixed(1)} L ${firstX} ${baseY.toFixed(1)} Z`;
    };

    const leadsCoords = pts.map((p) => ({ x: p.x, y: p.leadsY }));
    const followupsCoords = pts.map((p) => ({ x: p.x, y: p.followupsY }));
    const wonCoords = pts.map((p) => ({ x: p.x, y: p.wonY }));
    const lostCoords = pts.map((p) => ({ x: p.x, y: p.lostY }));

    const leadsLine = toSmooth(leadsCoords);
    const followupsLine = toSmooth(followupsCoords);
    const wonLine = toSmooth(wonCoords);
    const lostLine = toSmooth(lostCoords);

    return {
      maxVal,
      midVal,
      leadsLine,
      leadsArea: toArea(leadsLine, leadsCoords),
      followupsLine,
      followupsArea: toArea(followupsLine, followupsCoords),
      wonLine,
      wonArea: toArea(wonLine, wonCoords),
      lostLine,
      lostArea: toArea(lostLine, lostCoords),
      points: pts,
    };
  }
}
