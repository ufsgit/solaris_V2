import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import { DebouncedSearchComponent } from '../../../shared/components/debounced-search/debounced-search.component';
import { ReportLeadDrawerComponent } from '../components/report-lead-drawer.component';
import {
  DrilldownContext,
  REPORT_CHART_PALETTE,
  REPORT_PERIOD_OPTIONS,
  ReportPeriod,
  StatusAnalyticsItem,
  StatusAnalyticsResponse,
  StatusTypeBucket,
  buildPaginationItems,
  describeStrokeArc,
} from '../reports.models';
import { ReportsService } from '../reports.service';

interface GaugeSegment {
  bucket: StatusTypeBucket;
  path: string;
  color: string;
}

interface BubbleNode {
  item: StatusAnalyticsItem;
  cx: number;
  cy: number;
  r: number;
  color: string;
  shortLabel: string;
}

@Component({
  selector: 'app-status-report',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    DebouncedSearchComponent,
    ReportLeadDrawerComponent,
  ],
  template: `
    <div class="rpt-shell">
      <div class="rpt-aurora" aria-hidden="true"></div>
      <app-navbar activeId="reports-status" />

      <main class="rpt-main">
        <!-- Hero Bar -->
        <header class="rpt-hero">
          <div class="rpt-title-stack">
            <h1>Status Distribution Report</h1>
          </div>

          <div class="rpt-toolbar">
            @if (data(); as d) {
              @if (d.viewTypes.length > 0) {
                <div class="rpt-period-pills" role="tablist" aria-label="View scope">
                  <button
                    type="button"
                    class="rpt-period-btn"
                    [class.active]="selectedViewInId() === null"
                    (click)="setViewIn(null)"
                  >
                    All Views
                  </button>
                  @for (vt of d.viewTypes; track vt.viewInId) {
                    <button
                      type="button"
                      class="rpt-period-btn"
                      [class.active]="selectedViewInId() === vt.viewInId"
                      (click)="setViewIn(vt.viewInId)"
                    >
                      {{ vt.viewInName }} ({{ vt.leadCount }})
                    </button>
                  }
                </div>
              }
            }

            @if (period() === 'custom') {
              <div class="rpt-date-range" title="Filter by custom date range">
                <input
                  type="date"
                  [ngModel]="fromDate()"
                  (ngModelChange)="onFromDateChange($event)"
                  aria-label="From date"
                />
                <span>→</span>
                <input
                  type="date"
                  [ngModel]="toDate()"
                  (ngModelChange)="onToDateChange($event)"
                  aria-label="To date"
                />
                @if (fromDate() || toDate()) {
                  <button
                    type="button"
                    class="rpt-date-clear"
                    title="Clear custom date range"
                    (click)="clearCustomDates()"
                  >
                    ×
                  </button>
                }
              </div>
            }

            <div class="rpt-period-pills" role="tablist" aria-label="Date categorization">
              @for (opt of periodOptions; track opt.value) {
                <button
                  type="button"
                  class="rpt-period-btn"
                  [class.active]="period() === opt.value"
                  (click)="setPeriod(opt.value)"
                >
                  {{ opt.label }}
                </button>
              }
            </div>

            <button
              type="button"
              class="rpt-refresh-btn"
              [class.spinning]="loading()"
              title="Refresh status analytics"
              (click)="reloadAll()"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                <polyline points="21 3 21 9 15 9" />
              </svg>
            </button>
          </div>
        </header>

        @if (data(); as d) {
          <!-- 4 Animated KPI Bento Cards -->
          <section class="rpt-kpi-grid">
            <article class="rpt-kpi-card" style="--idx: 0">
              <div class="rpt-kpi-head">
                <span class="rpt-kpi-label">Total Categorized Leads</span>
                <span class="rpt-kpi-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="14" width="7" height="7" rx="1" />
                    <rect x="3" y="14" width="7" height="7" rx="1" />
                  </svg>
                </span>
              </div>
              <div class="rpt-kpi-value">{{ animTotalLeads() }}</div>
              <div class="rpt-kpi-foot">
                <span>{{ d.kpis.populatedStatuses }} stages with leads</span>
                <span class="rpt-pill-badge">{{ d.kpis.openLeads }} open</span>
              </div>
            </article>

            <article
              class="rpt-kpi-card clickable"
              style="--idx: 1"
              (click)="
                d.kpis.dominantStatusId &&
                  openStatusIdDrilldown(d.kpis.dominantStatusId, d.kpis.dominantStatusName)
              "
            >
              <div class="rpt-kpi-head">
                <span class="rpt-kpi-label">Dominant Pipeline Stage</span>
                <span class="rpt-kpi-icon amber">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                </span>
              </div>
              <div class="rpt-kpi-value text-val">{{ d.kpis.dominantStatusName }}</div>
              <div class="rpt-kpi-foot">
                <span>{{ animDominantCount() }} leads held</span>
                <span class="rpt-pill-badge amber">{{ d.kpis.dominantStatusShare }}% concentration</span>
              </div>
            </article>

            <article class="rpt-kpi-card" style="--idx: 2">
              <div class="rpt-kpi-head">
                <span class="rpt-kpi-label">Won &amp; Completed Velocity</span>
                <span class="rpt-kpi-icon emerald">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                </span>
              </div>
              <div class="rpt-kpi-value">{{ d.kpis.wonLeads + d.kpis.completedLeads }}</div>
              <div class="rpt-kpi-foot">
                <span>{{ d.kpis.positiveRate }}% positive outcome</span>
                <span class="rpt-pill-badge rose">{{ d.kpis.lossLeads }} loss</span>
              </div>
            </article>

            <article class="rpt-kpi-card" style="--idx: 3">
              <div class="rpt-kpi-head">
                <span class="rpt-kpi-label">Stage Follow-up Pulse</span>
                <span class="rpt-kpi-icon violet">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                  </svg>
                </span>
              </div>
              <div class="rpt-kpi-value">{{ animFollowups() }}</div>
              <div class="rpt-kpi-foot">
                <span>{{ d.kpis.avgFollowups }} avg / lead</span>
                @if (d.kpis.overdueLeads > 0) {
                  <span class="rpt-pill-badge rose">{{ d.kpis.overdueLeads }} overdue</span>
                } @else {
                  <span class="rpt-pill-badge emerald">All on schedule</span>
                }
              </div>
            </article>
          </section>

          <!-- Row 1 Charts: 180° Semi-Circular Outcome Arch Gauge + Levitating Orbital Bubble Cluster -->
          <section class="rpt-charts-grid-2">
            <!-- Chart 1: 180° Semi-Circular Pipeline Outcome Arch Gauge -->
            <div class="rpt-panel" style="--idx: 1">
              <div class="rpt-panel-head">
                <div class="rpt-panel-titles">
                  <h2>180° Pipeline Outcome Arch Gauge</h2>
                  <span>Live balance across Open, Won, Completed, and Loss status types</span>
                </div>
                <span class="rpt-interactive-hint">Click bucket to inspect leads</span>
              </div>

              <div style="display: flex; flex-direction: column; align-items: center; gap: 14px">
                <div style="position: relative; width: 290px; height: 162px; display: flex; justify-content: center">
                  <svg viewBox="0 0 290 165" width="290" height="165">
                    <!-- Background 180 deg Arch Track -->
                    <path
                      [attr.d]="gaugeTrackPath"
                      fill="none"
                      stroke="var(--color-surface-muted)"
                      stroke-width="22"
                      stroke-linecap="round"
                    />

                    @for (seg of gaugeSegments(); track seg.bucket.key; let idx = $index) {
                      <path
                        class="rpt-orbit-arc"
                        [style.--idx]="idx"
                        pathLength="100"
                        [attr.d]="seg.path"
                        fill="none"
                        [attr.stroke]="seg.color"
                        stroke-width="22"
                        stroke-linecap="butt"
                        (click)="openBucketDrilldown(seg.bucket)"
                      />
                    }
                  </svg>

                  <div
                    style="position: absolute; bottom: 8px; text-align: center; display: flex; flex-direction: column; align-items: center"
                  >
                    <span style="font-size: 28px; font-weight: 800; line-height: 1; color: var(--color-text)">
                      {{ d.kpis.totalLeads }}
                    </span>
                    <span style="font-size: 11px; font-weight: 700; color: var(--color-primary)">
                      Pipeline Leads
                    </span>
                  </div>
                </div>

                <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; width: 100%">
                  @for (b of d.typeBreakdown; track b.key) {
                    <button
                      type="button"
                      class="rpt-orbit-row"
                      style="text-align: left"
                      (click)="openBucketDrilldown(b)"
                    >
                      <span style="display: inline-flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 700; color: var(--color-text)">
                        <i
                          style="width: 9px; height: 9px; border-radius: 50%; display: inline-block"
                          [style.background]="getBucketColor(b.key)"
                        ></i>
                        {{ b.label }}
                      </span>
                      <span style="font-size: 11.5px; color: var(--color-text-muted)">
                        <b style="color: var(--color-text)">{{ b.leadCount }}</b> ({{ b.sharePct }}%)
                      </span>
                    </button>
                  }
                </div>
              </div>
            </div>

            <!-- Chart 2: Levitating Orbital Bubble Cluster -->
            <div class="rpt-panel" style="--idx: 2">
              <div class="rpt-panel-head">
                <div class="rpt-panel-titles">
                  <h2>Levitating Stage Gravity Cluster</h2>
                  <span>Sphere area scales with stage volume — hover to spotlight, click to drill down</span>
                </div>
                <span class="rpt-interactive-hint">Golden-angle spiral cluster</span>
              </div>

              @if (bubbleNodes().length === 0) {
                <div class="rpt-empty-box">
                  <h3>No populated stages</h3>
                  <p>Assign statuses to leads to populate the gravity cluster.</p>
                </div>
              } @else {
                <div style="position: relative; width: 100%; height: 270px" (mouseleave)="hoveredStatusId.set(null)">
                  @if (hoveredBubbleStatus(); as hs) {
                    <div class="rpt-floating-tooltip">
                      <strong>{{ hs.statusName }} ({{ hs.statusTypeName }})</strong>
                      <span>Volume: <b style="color: var(--color-primary)">{{ hs.leadCount }} leads ({{ hs.sharePct }}%)</b></span>
                      <span>Follow-ups: <b>{{ hs.followupCount }}</b> ({{ hs.avgFollowups }} avg)</span>
                    </div>
                  }

                  <svg viewBox="0 0 560 270" width="100%" height="100%">
                    @for (node of bubbleNodes(); track node.item.statusId; let idx = $index) {
                      <g
                        class="rpt-bubble-node"
                        [style.--idx]="idx"
                        [class.dimmed]="
                          hoveredStatusId() !== null && hoveredStatusId() !== node.item.statusId
                        "
                        (mouseenter)="hoveredStatusId.set(node.item.statusId)"
                        (click)="openStatusDrilldown(node.item)"
                      >
                        <circle
                          [attr.cx]="node.cx"
                          [attr.cy]="node.cy"
                          [attr.r]="hoveredStatusId() === node.item.statusId ? node.r + 4 : node.r"
                          [attr.fill]="node.color"
                          fill-opacity="0.22"
                          [attr.stroke]="node.color"
                          stroke-width="2.2"
                          style="transition: r 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)"
                        />
                        <text
                          [attr.x]="node.cx"
                          [attr.y]="node.cy - 2"
                          text-anchor="middle"
                          fill="var(--color-text)"
                          font-size="13"
                          font-weight="800"
                        >
                          {{ node.item.leadCount }}
                        </text>
                        <text
                          [attr.x]="node.cx"
                          [attr.y]="node.cy + 12"
                          text-anchor="middle"
                          fill="var(--color-text-muted)"
                          font-size="9.5"
                          font-weight="700"
                        >
                          {{ node.shortLabel }}
                        </text>
                      </g>
                    }
                  </svg>
                </div>
              }
            </div>
          </section>

          <!-- Server-Side Paginated Status Analytics Dossier Deck (ZERO TABLES!) -->
          <section class="rpt-deck-section">
            <div class="rpt-deck-header">
              <div class="rpt-deck-title">
                <h2>Pipeline Stage Analytics Dossiers</h2>
                <span class="rpt-pill-badge">{{ d.pagination.total }} Stages</span>
              </div>

              <div class="rpt-deck-controls">
                <div class="rpt-filter-chips">
                  @for (f of outcomeFilters; track f.value) {
                    <button
                      type="button"
                      class="rpt-chip-btn"
                      [class.active]="statusTypeFilter() === f.value"
                      (click)="setStatusTypeFilter(f.value)"
                    >
                      {{ f.label }}
                    </button>
                  }
                </div>

                <app-debounced-search
                  placeholder="Search status stage..."
                  [value]="search()"
                  (searchChange)="onSearchChange($event)"
                />
              </div>
            </div>

            @if (d.items.length === 0) {
              <div class="rpt-empty-box">
                <h3>No matching pipeline stages</h3>
                <p>Reset the outcome filter or search query.</p>
              </div>
            } @else {
              <div class="rpt-cards-grid">
                @for (st of d.items; track st.statusId; let idx = $index) {
                  <article
                    class="rpt-dossier-card"
                    [style.--idx]="idx"
                    [style.--card-accent]="resolveStageColor(st, idx)"
                    (click)="openStatusDrilldown(st)"
                  >
                    <div class="rpt-dossier-top">
                      <div class="rpt-identity">
                        <span class="rpt-avatar-badge">#{{ st.sequence }}</span>
                        <div class="rpt-identity-text">
                          <strong>{{ st.statusName }}</strong>
                          <span>{{ st.viewInName }} View · {{ st.statusTypeName }}</span>
                        </div>
                      </div>
                      <div class="rpt-big-metric">
                        <span class="val">{{ st.leadCount }}</span>
                        <span class="sub">{{ st.sharePct }}% share</span>
                      </div>
                    </div>

                    <div class="rpt-liquid-track">
                      <div
                        class="rpt-liquid-fill"
                        [style.width.%]="st.leadCount > 0 ? Math.max(5, st.sharePct) : 0"
                      ></div>
                    </div>

                    <div class="rpt-mini-metrics">
                      <span class="rpt-mini-tag">Follow-ups: <b>{{ st.followupCount }}</b> ({{ st.avgFollowups }} avg)</span>
                      <span class="rpt-mini-tag">
                        Follow Rule: <b>{{ st.isFollow ? 'Required' : 'Optional' }}</b>
                      </span>
                      @if (st.isTransfer) {
                        <span class="rpt-mini-tag">
                          Transfer: <b>{{ st.transDepartmentName || 'Enabled' }}</b>
                        </span>
                      }
                      @if (st.overdueCount > 0) {
                        <span class="rpt-pill-badge rose">{{ st.overdueCount }} overdue</span>
                      }
                    </div>

                    <p class="rpt-insight-note">{{ st.insightText }}</p>

                    <div class="rpt-dossier-foot">
                      <span>Top Owner: {{ st.topAssigneeName }}</span>
                      <span class="rpt-explore-cta">Inspect Stage Leads →</span>
                    </div>
                  </article>
                }
              </div>
            }

            <!-- Server-Side Pagination Controls -->
            <footer class="rpt-pagination-bar">
              <div class="rpt-page-info">
                <span>
                  @if (d.pagination.total === 0) {
                    Showing 0 stages
                  } @else {
                    Showing {{ rangeStart() }}–{{ rangeEnd() }} of {{ d.pagination.total }} stages
                  }
                </span>
                <label style="display: inline-flex; align-items: center; gap: 6px">
                  <span>Cards / page</span>
                  <select [ngModel]="limit()" (ngModelChange)="onLimitChange($event)">
                    @for (sz of pageSizeOptions; track sz) {
                      <option [ngValue]="sz">{{ sz }}</option>
                    }
                  </select>
                </label>
              </div>

              <div class="rpt-page-btns">
                <button
                  type="button"
                  class="rpt-page-btn"
                  [disabled]="page() <= 1 || loading()"
                  (click)="goToPage(1)"
                >
                  «
                </button>
                <button
                  type="button"
                  class="rpt-page-btn"
                  [disabled]="page() <= 1 || loading()"
                  (click)="goToPage(page() - 1)"
                >
                  ‹ Prev
                </button>
                @for (p of pageItems(); track $index) {
                  @if (p === '...') {
                    <span style="padding: 0 5px; color: var(--color-text-muted)">…</span>
                  } @else {
                    <button
                      type="button"
                      class="rpt-page-btn"
                      [class.active]="p === page()"
                      [disabled]="loading()"
                      (click)="goToPage(+p)"
                    >
                      {{ p }}
                    </button>
                  }
                }
                <button
                  type="button"
                  class="rpt-page-btn"
                  [disabled]="page() >= d.pagination.totalPages || loading()"
                  (click)="goToPage(page() + 1)"
                >
                  Next ›
                </button>
                <button
                  type="button"
                  class="rpt-page-btn"
                  [disabled]="page() >= d.pagination.totalPages || loading()"
                  (click)="goToPage(d.pagination.totalPages)"
                >
                  »
                </button>
              </div>
            </footer>
          </section>
        } @else if (loading()) {
          <div class="rpt-empty-box">
            <h3>Mapping pipeline stage taxonomy...</h3>
            <p>Aggregating status distribution and follow-up telemetry.</p>
          </div>
        }
      </main>

      <app-report-lead-drawer
        [context]="drawerContext()"
        (closed)="drawerContext.set(null)"
      />
    </div>
  `,
})
export class StatusReportComponent implements OnInit {
  private readonly reportsService = inject(ReportsService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly Math = Math;
  readonly periodOptions = REPORT_PERIOD_OPTIONS;
  readonly pageSizeOptions = [6, 9, 12, 18];
  readonly outcomeFilters = [
    { value: 'all', label: 'All Stages' },
    { value: 'open', label: 'Open' },
    { value: 'won', label: 'Won' },
    { value: 'completed', label: 'Completed' },
    { value: 'loss', label: 'Loss' },
  ];

  readonly gaugeTrackPath = describeStrokeArc(145, 145, 114, -90, 90);

  readonly loading = signal(false);
  readonly data = signal<StatusAnalyticsResponse | null>(null);
  readonly period = signal<ReportPeriod>('this_month');
  readonly fromDate = signal('');
  readonly toDate = signal('');
  readonly selectedViewInId = signal<number | null>(null);
  readonly statusTypeFilter = signal('all');
  readonly search = signal('');
  readonly page = signal(1);
  readonly limit = signal(6);

  readonly hoveredStatusId = signal<number | null>(null);
  readonly drawerContext = signal<DrilldownContext | null>(null);

  readonly animTotalLeads = signal(0);
  readonly animDominantCount = signal(0);
  readonly animFollowups = signal(0);
  private rafId: number | null = null;

  private readonly useHarmonizedPalette = computed(() => {
    const list = this.data()?.chartStatuses ?? [];
    const distinct = new Set(list.map((s) => (s.color || '').toLowerCase()));
    return distinct.size <= 1;
  });

  readonly gaugeSegments = computed<GaugeSegment[]>(() => {
    const buckets = (this.data()?.typeBreakdown ?? []).filter((b) => b.leadCount > 0);
    const total = buckets.reduce((acc, b) => acc + b.leadCount, 0);
    if (total === 0) return [];

    let cursor = -90;
    return buckets.map((bucket) => {
      const sweep = (bucket.leadCount / total) * 180;
      const path = describeStrokeArc(145, 145, 114, cursor + 0.6, cursor + sweep - 0.6);
      cursor += sweep;
      return {
        bucket,
        path,
        color: this.getBucketColor(bucket.key),
      };
    });
  });

  readonly bubbleNodes = computed<BubbleNode[]>(() => {
    const list = (this.data()?.chartStatuses ?? []).slice(0, 10);
    if (list.length === 0) return [];
    const maxCount = Math.max(1, ...list.map((s) => s.leadCount));
    const goldenAngle = 2.39996; // radians (~137.5 deg)

    return list.map((item, idx) => {
      const norm = item.leadCount > 0 ? Math.sqrt(item.leadCount / maxCount) : 0.25;
      const r = Number((23 + norm * 25).toFixed(1));
      const cx =
        idx === 0
          ? 280
          : Number((280 + Math.cos(idx * goldenAngle) * (66 + idx * 17)).toFixed(1));
      const cy =
        idx === 0
          ? 135
          : Number((135 + Math.sin(idx * goldenAngle) * (44 + idx * 7.5)).toFixed(1));
      const clampedX = Math.min(560 - r - 10, Math.max(r + 10, cx));
      const clampedY = Math.min(270 - r - 10, Math.max(r + 10, cy));
      const shortLabel =
        item.statusName.length > 10 ? item.statusName.slice(0, 9) + '…' : item.statusName;

      return {
        item,
        cx: clampedX,
        cy: clampedY,
        r,
        color: this.resolveStageColor(item, idx),
        shortLabel,
      };
    });
  });

  readonly hoveredBubbleStatus = computed(() => {
    const id = this.hoveredStatusId();
    if (!id) return null;
    return (this.data()?.chartStatuses ?? []).find((s) => s.statusId === id) ?? null;
  });

  readonly rangeStart = computed(() => {
    const p = this.data()?.pagination;
    if (!p || p.total === 0) return 0;
    return (p.page - 1) * p.limit + 1;
  });

  readonly rangeEnd = computed(() => {
    const p = this.data()?.pagination;
    if (!p) return 0;
    return Math.min(p.page * p.limit, p.total);
  });

  readonly pageItems = computed(() => {
    const p = this.data()?.pagination;
    return buildPaginationItems(this.page(), p?.totalPages ?? 1);
  });

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    });
    this.reloadAll();
  }

  setPeriod(p: ReportPeriod): void {
    if (this.period() === p) return;
    this.period.set(p);
    if (p !== 'custom') {
      this.fromDate.set('');
      this.toDate.set('');
      this.page.set(1);
      this.reloadAll();
    } else if (this.fromDate() || this.toDate()) {
      this.page.set(1);
      this.reloadAll();
    }
  }

  onFromDateChange(val: string): void {
    this.fromDate.set(val || '');
    this.page.set(1);
    this.reloadAll();
  }

  onToDateChange(val: string): void {
    this.toDate.set(val || '');
    this.page.set(1);
    this.reloadAll();
  }

  clearCustomDates(): void {
    this.fromDate.set('');
    this.toDate.set('');
    this.page.set(1);
    this.reloadAll();
  }

  setViewIn(id: number | null): void {
    if (this.selectedViewInId() === id) return;
    this.selectedViewInId.set(id);
    this.page.set(1);
    this.reloadAll();
  }

  setStatusTypeFilter(val: string): void {
    if (this.statusTypeFilter() === val) return;
    this.statusTypeFilter.set(val);
    this.page.set(1);
    this.reloadAll();
  }

  onSearchChange(val: string): void {
    this.search.set(val);
    this.page.set(1);
    this.reloadAll();
  }

  onLimitChange(sz: number): void {
    this.limit.set(Number(sz) || 6);
    this.page.set(1);
    this.reloadAll();
  }

  goToPage(target: number): void {
    const totalPages = this.data()?.pagination.totalPages ?? 1;
    const clamped = Math.min(Math.max(1, target), totalPages);
    if (clamped === this.page()) return;
    this.page.set(clamped);
    this.reloadAll();
  }

  reloadAll(): void {
    this.loading.set(true);
    this.reportsService
      .getStatusAnalytics({
        period: this.period(),
        fromDate: this.period() === 'custom' ? this.fromDate() || undefined : undefined,
        toDate: this.period() === 'custom' ? this.toDate() || undefined : undefined,
        viewInId: this.selectedViewInId(),
        statusType: this.statusTypeFilter(),
        search: this.search(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (res) => {
          this.data.set(res);
          this.animateCounters(
            res.kpis.totalLeads,
            res.kpis.dominantStatusCount,
            res.kpis.totalFollowups
          );
        },
      });
  }

  openStatusDrilldown(st: StatusAnalyticsItem): void {
    this.drawerContext.set({
      dimension: 'status',
      value: String(st.statusId),
      title: `${st.statusName} — Stage Leads`,
      subtitle: `${st.leadCount} leads (${st.sharePct}% of pipeline) · ${st.statusTypeName}`,
      period: this.period(),
      fromDate: this.period() === 'custom' ? this.fromDate() || undefined : undefined,
      toDate: this.period() === 'custom' ? this.toDate() || undefined : undefined,
    });
  }

  openStatusIdDrilldown(statusId: number, statusName: string): void {
    this.drawerContext.set({
      dimension: 'status',
      value: String(statusId),
      title: `${statusName} — Stage Leads`,
      subtitle: `Dominant pipeline stage lead records`,
      period: this.period(),
      fromDate: this.period() === 'custom' ? this.fromDate() || undefined : undefined,
      toDate: this.period() === 'custom' ? this.toDate() || undefined : undefined,
    });
  }

  openBucketDrilldown(b: StatusTypeBucket): void {
    this.drawerContext.set({
      dimension: 'statusType',
      value: b.key,
      title: `${b.label} — Leads`,
      subtitle: `${b.leadCount} leads (${b.sharePct}% of total pipeline)`,
      period: this.period(),
      fromDate: this.period() === 'custom' ? this.fromDate() || undefined : undefined,
      toDate: this.period() === 'custom' ? this.toDate() || undefined : undefined,
    });
  }

  getBucketColor(key: string): string {
    if (key === 'won') return 'var(--color-success)';
    if (key === 'completed') return 'var(--color-cyan)';
    if (key === 'loss') return 'var(--color-error)';
    return 'var(--color-primary)';
  }

  resolveStageColor(st: StatusAnalyticsItem, idx: number): string {
    const raw = (st.color || '').trim().toLowerCase();
    if (this.useHarmonizedPalette() || !raw || raw === '#000000' || raw === '#007bff') {
      return REPORT_CHART_PALETTE[idx % REPORT_CHART_PALETTE.length];
    }
    return st.color;
  }

  private animateCounters(targetTotal: number, targetDom: number, targetFu: number): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    const sTotal = this.animTotalLeads();
    const sDom = this.animDominantCount();
    const sFu = this.animFollowups();
    const duration = 680;
    const t0 = performance.now();

    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const e = 1 - Math.pow(1 - p, 3);
      this.animTotalLeads.set(Math.round(sTotal + (targetTotal - sTotal) * e));
      this.animDominantCount.set(Math.round(sDom + (targetDom - sDom) * e));
      this.animFollowups.set(Math.round(sFu + (targetFu - sFu) * e));
      if (p < 1) {
        this.rafId = requestAnimationFrame(step);
      }
    };
    this.rafId = requestAnimationFrame(step);
  }
}
