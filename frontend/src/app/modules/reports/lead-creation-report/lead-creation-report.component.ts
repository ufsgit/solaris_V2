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
  CreatorAnalyticsItem,
  DrilldownContext,
  LeadCreationAnalyticsResponse,
  REPORT_CHART_PALETTE,
  REPORT_PERIOD_OPTIONS,
  ReportPeriod,
  buildPaginationItems,
  buildSmoothSpline,
  describeStrokeArc,
} from '../reports.models';
import { ReportsService } from '../reports.service';

interface OrbitRingItem {
  creator: CreatorAnalyticsItem;
  trackPath: string;
  valuePath: string;
  color: string;
  radius: number;
}

@Component({
  selector: 'app-lead-creation-report',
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
      <app-navbar activeId="reports-lead-creation" />

      <main class="rpt-main">
        <!-- Hero Header with Date Categorization (Today, This Month, Last Month, Custom Range) -->
        <header class="rpt-hero">
          <div class="rpt-title-stack">
            <h1>Lead Creation Report</h1>
          </div>

          <div class="rpt-toolbar">
            @if (period() === 'custom') {
              <div class="rpt-date-range" title="Filter by leads.created_at date range">
                <span>created_at:</span>
                <input
                  type="date"
                  [ngModel]="fromDate()"
                  (ngModelChange)="onFromDateChange($event)"
                  aria-label="Created from date"
                />
                <span>→</span>
                <input
                  type="date"
                  [ngModel]="toDate()"
                  (ngModelChange)="onToDateChange($event)"
                  aria-label="Created to date"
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

            <div class="rpt-period-pills" role="tablist" aria-label="Creation date categorization">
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
              title="Refresh report"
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
          <!-- 2 Animated KPI Bento Cards -->
          <section class="rpt-kpi-grid cols-2">
            <article class="rpt-kpi-card" style="--idx: 0">
              <div class="rpt-kpi-head">
                <span class="rpt-kpi-label">Total Leads Created</span>
                <span class="rpt-kpi-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </div>
              <div class="rpt-kpi-value">{{ animTotalCreated() }}</div>
              <div class="rpt-kpi-foot">
                <span>{{ d.kpis.dailyVelocity }} leads / active day</span>
                <span class="rpt-pill-badge">{{ d.kpis.activeLeads }} open</span>
              </div>
            </article>

            <article
              class="rpt-kpi-card clickable"
              style="--idx: 1"
              (click)="d.kpis.peakDate && openDateDrilldown(d.kpis.peakDate, d.kpis.peakDateLabel)"
            >
              <div class="rpt-kpi-head">
                <span class="rpt-kpi-label">Peak Creation Date</span>
                <span class="rpt-kpi-icon cyan">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </span>
              </div>
              <div class="rpt-kpi-value text-val">{{ d.kpis.peakDateLabel }}</div>
              <div class="rpt-kpi-foot">
                <span>Highest single-day intake</span>
                <span class="rpt-pill-badge emerald">{{ animPeakCount() }} leads</span>
              </div>
            </article>
          </section>

          <!-- Chart 1 (Full-Width): Chronological created_at Impulse Stem & Dual-Spline Timeline -->
          <section class="rpt-panel" style="--idx: 1">
            <div class="rpt-panel-head">
              <div class="rpt-panel-titles">
                <h2>Lead Creation Date Impulse Timeline </h2>
               
              </div>
              <div class="rpt-filter-chips">
                <span class="rpt-pill-badge">● Total Created</span>
                <span class="rpt-pill-badge emerald">● Converted</span>
              </div>
            </div>

            @if (impulseChart().points.length === 0) {
              <div class="rpt-empty-box">
                <h3>No creation dates in window</h3>
                <p>Select All Time or widen the created_at date range.</p>
              </div>
            } @else {
              <div class="rpt-stream-stage" (mouseleave)="hoveredDateIdx.set(null)">
                @if (hoveredDatePoint(); as hp) {
                  <div class="rpt-floating-tooltip">
                    <strong>{{ hp.raw.fullLabel }}</strong>
                    <span>Created: <b style="color: var(--color-primary)">{{ hp.raw.count }} leads</b></span>
                    <span>Active: <b>{{ hp.raw.activeCount }}</b> · Converted: <b>{{ hp.raw.convertedCount }}</b></span>
                    <span>Contributors: <b>{{ hp.raw.creatorsOnDay }}</b> (incl. {{ hp.raw.sampleCreator }})</span>
                  </div>
                }

                <svg viewBox="0 0 880 205" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="creationStemGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="var(--color-primary)" stop-opacity="0.9" />
                      <stop offset="100%" stop-color="var(--color-primary)" stop-opacity="0.18" />
                    </linearGradient>
                  </defs>

                  <line x1="38" y1="22" x2="856" y2="22" stroke="var(--chart-grid)" stroke-width="1" />
                  <line x1="38" y1="96" x2="856" y2="96" stroke="var(--chart-grid)" stroke-width="1" />
                  <line x1="38" y1="170" x2="856" y2="170" stroke="var(--chart-grid)" stroke-width="1" />

                  <text x="6" y="26" fill="var(--color-text-muted)" font-size="10">{{ impulseChart().maxY }}</text>
                  <text x="6" y="100" fill="var(--color-text-muted)" font-size="10">{{ impulseChart().midY }}</text>
                  <text x="6" y="173" fill="var(--color-text-muted)" font-size="10">0</text>

                  <!-- Glowing vertical impulse stems per created_at date -->
                  @for (pt of impulseChart().points; track pt.raw.date; let idx = $index) {
                    <line
                      [attr.x1]="pt.x"
                      [attr.y1]="170"
                      [attr.x2]="pt.x"
                      [attr.y2]="pt.y"
                      stroke="url(#creationStemGrad)"
                      [attr.stroke-width]="hoveredDateIdx() === idx ? 8 : 5"
                      stroke-linecap="round"
                      style="cursor: pointer; transition: stroke-width 0.18s ease"
                      (mouseenter)="hoveredDateIdx.set(idx)"
                      (click)="openDateDrilldown(pt.raw.date, pt.raw.fullLabel)"
                    />
                  }

                  <!-- Smooth Bezier Envelope Line -->
                  <path
                    class="rpt-spline-path"
                    pathLength="100"
                    [attr.d]="impulseChart().totalSpline"
                    fill="none"
                    stroke="var(--color-primary)"
                    stroke-width="2.4"
                    stroke-linecap="round"
                  />

                  <!-- Converted Bezier Line -->
                  <path
                    class="rpt-spline-path"
                    pathLength="100"
                    [attr.d]="impulseChart().convertedSpline"
                    fill="none"
                    stroke="var(--color-success)"
                    stroke-width="2"
                    stroke-dasharray="3 2"
                    stroke-linecap="round"
                  />

                  @for (pt of impulseChart().points; track pt.raw.date; let idx = $index) {
                    <circle
                      [attr.cx]="pt.x"
                      [attr.cy]="pt.y"
                      [attr.r]="hoveredDateIdx() === idx ? 6.5 : 4.2"
                      fill="var(--color-surface)"
                      stroke="var(--color-primary)"
                      stroke-width="2.5"
                      style="cursor: pointer; transition: r 0.16s ease"
                      (mouseenter)="hoveredDateIdx.set(idx)"
                      (click)="openDateDrilldown(pt.raw.date, pt.raw.fullLabel)"
                    />

                    @if (idx % impulseChart().labelStep === 0 || idx === impulseChart().points.length - 1) {
                      <text
                        [attr.x]="pt.x"
                        y="191"
                        text-anchor="middle"
                        fill="var(--color-text-muted)"
                        font-size="10"
                      >
                        {{ pt.raw.label }}
                      </text>
                    }
                  }
                </svg>
              </div>
            }
          </section>

          <!-- Row 2 Charts: Concentric Creator Activity Rings + 2D Day×Time Creation Rhythm Heatmap -->
          <section class="rpt-charts-grid-2">
            <!-- Chart 2: Concentric Neon Orbital Creator Rings -->
            <div class="rpt-panel" style="--idx: 2">
              <div class="rpt-panel-head">
                <div class="rpt-panel-titles">
                  <h2>Concentric Creator Activity Orbits</h2>
                  <span>270° radial sweep comparing top lead generators</span>
                </div>
                <span class="rpt-interactive-hint">Click ring or user to inspect leads</span>
              </div>

              @if (orbitRings().length === 0) {
                <div class="rpt-empty-box">
                  <h3>No creator activity</h3>
                  <p>No users generated leads in this date window.</p>
                </div>
              } @else {
                <div class="rpt-orbit-layout" (mouseleave)="hoveredUserId.set(null)">
                  <div style="position: relative; width: 240px; height: 240px; display: flex; align-items: center; justify-content: center">
                    <svg viewBox="0 0 240 240" width="240" height="240">
                      @for (ring of orbitRings(); track ring.creator.userId; let idx = $index) {
                        <path
                          [attr.d]="ring.trackPath"
                          fill="none"
                          stroke="var(--color-surface-muted)"
                          stroke-width="10"
                          stroke-linecap="round"
                        />
                        <path
                          class="rpt-orbit-arc"
                          [style.--idx]="idx"
                          pathLength="100"
                          [attr.d]="ring.valuePath"
                          fill="none"
                          [attr.stroke]="ring.color"
                          [attr.stroke-width]="hoveredUserId() === ring.creator.userId ? 13 : 10"
                          stroke-linecap="round"
                          (mouseenter)="hoveredUserId.set(ring.creator.userId)"
                          (click)="openCreatorDrilldown(ring.creator)"
                        />
                      }
                    </svg>

                    <div class="rpt-rose-hud" style="width: 84px; height: 84px">
                      @if (hoveredOrbitCreator(); as hc) {
                        <span class="hud-val">{{ hc.createdCount }}</span>
                        <span class="hud-lbl">{{ hc.userName }}</span>
                        <span class="hud-sub">{{ hc.sharePct }}% share</span>
                      } @else {
                        <span class="hud-val">{{ d.kpis.totalLeadsCreated }}</span>
                        <span class="hud-lbl">Team Total</span>
                        <span class="hud-sub">{{ d.kpis.activeCreatorsCount }} active</span>
                      }
                    </div>
                  </div>

                  <div class="rpt-orbit-list">
                    @for (ring of orbitRings(); track ring.creator.userId) {
                      <div
                        class="rpt-orbit-row"
                        [class.active]="hoveredUserId() === ring.creator.userId"
                        (mouseenter)="hoveredUserId.set(ring.creator.userId)"
                        (click)="openCreatorDrilldown(ring.creator)"
                      >
                        <span style="display: inline-flex; align-items: center; gap: 8px; font-size: 12.5px; font-weight: 700">
                          <i
                            style="width: 10px; height: 10px; border-radius: 50%; display: inline-block"
                            [style.background]="ring.color"
                          ></i>
                          {{ ring.creator.userName }}
                        </span>
                        <span style="font-size: 12px; color: var(--color-text-muted)">
                          <b style="color: var(--color-text)">{{ ring.creator.createdCount }}</b> leads ({{ ring.creator.sharePct }}%)
                        </span>
                      </div>
                    }
                  </div>
                </div>
              }
            </div>

            <!-- Chart 3: 2D Day-of-Week × Time-of-Day Creation Rhythm Matrix -->
            <div class="rpt-panel" style="--idx: 3">
              <div class="rpt-panel-head">
                <div class="rpt-panel-titles">
                  <h2>Creation Timestamp Rhythm Matrix</h2>
                  <span>Weekday × time-of-day density derived from leads.created_at</span>
                </div>
                <span class="rpt-interactive-hint">Peak intensity highlighted</span>
              </div>

              <div class="rpt-heatmap-grid">
                <div></div>
                @for (day of d.rhythmHeatmap.weekdays; track day) {
                  <div class="rpt-heat-head">{{ day }}</div>
                }

                @for (row of d.rhythmHeatmap.rows; track row.slotIndex; let rIdx = $index) {
                  <div class="rpt-heat-slot">{{ row.slotLabel }}</div>
                  @for (cell of row.days; track cell.weekdayIndex; let cIdx = $index) {
                    <div
                      class="rpt-heat-cell"
                      [style.--idx]="rIdx * 7 + cIdx"
                      [ngStyle]="getHeatCellStyle(cell.count, d.rhythmHeatmap.maxCount)"
                      [title]="cell.weekdayLabel + ' · ' + row.slotLabel + ': ' + cell.count + ' leads created'"
                    >
                      {{ cell.count > 0 ? cell.count : '·' }}
                    </div>
                  }
                }
              </div>
            </div>
          </section>

          <!-- Server-Side Paginated User Creation Dossier Cards ("What Each User Did") (ZERO TABLES!) -->
          <section class="rpt-deck-section">
            <div class="rpt-deck-header">
              <div class="rpt-deck-title">
                <h2>User Creation Activity &amp; Analytics Dossiers</h2>
                <span class="rpt-pill-badge">{{ d.pagination.total }} Team Members</span>
              </div>

              <div class="rpt-deck-controls">
                <app-debounced-search
                  placeholder="Search user, branch, department..."
                  [value]="search()"
                  (searchChange)="onSearchChange($event)"
                />

                <select
                  class="rpt-sort-select"
                  [ngModel]="sort()"
                  (ngModelChange)="onSortChange($event)"
                  aria-label="Sort team members"
                >
                  <option value="created">Sort: Most Leads Created</option>
                  <option value="won">Sort: Most Converted</option>
                  <option value="followups">Sort: Most Follow-ups</option>
                  <option value="recent">Sort: Most Recent Creation</option>
                </select>
              </div>
            </div>

            @if (d.items.length === 0) {
              <div class="rpt-empty-box">
                <h3>No matching users</h3>
                <p>Clear your search query to browse team members.</p>
              </div>
            } @else {
              <div class="rpt-cards-grid">
                @for (u of d.items; track u.userId; let idx = $index) {
                  <article
                    class="rpt-dossier-card"
                    [style.--idx]="idx"
                    [style.--card-accent]="getPaletteColor(idx)"
                    (click)="openCreatorDrilldown(u)"
                  >
                    <div class="rpt-dossier-top">
                      <div class="rpt-identity">
                        <span class="rpt-avatar-badge">{{ getInitials(u.userName) }}</span>
                        <div class="rpt-identity-text">
                          <strong>{{ u.userName }}</strong>
                          <span>{{ u.roleName }} · {{ u.branchName }} · {{ u.departmentName }}</span>
                        </div>
                      </div>
                      <div class="rpt-big-metric">
                        <span class="val">{{ u.createdCount }}</span>
                        <span class="sub">{{ u.sharePct }}% share</span>
                      </div>
                    </div>

                    <!-- Mini User Creation Sparkline + Share Progress -->
                    <div style="display: flex; align-items: center; gap: 10px">
                      <div class="rpt-liquid-track" style="flex: 1">
                        <div
                          class="rpt-liquid-fill"
                          [style.width.%]="u.createdCount > 0 ? Math.max(6, u.sharePct) : 0"
                        ></div>
                      </div>
                      <svg viewBox="0 0 84 24" width="84" height="24" aria-hidden="true">
                        <path
                          [attr.d]="buildMiniSparkline(u.sparkline)"
                          fill="none"
                          [attr.stroke]="getPaletteColor(idx)"
                          stroke-width="2"
                          stroke-linecap="round"
                        />
                      </svg>
                    </div>

                    <div class="rpt-mini-metrics">
                      <span class="rpt-mini-tag">Active: <b>{{ u.activeCount }}</b></span>
                      <span class="rpt-mini-tag">
                        Converted: <b>{{ u.wonCount + u.completedCount }}</b> ({{ u.conversionRate }}%)
                      </span>
                      <span class="rpt-mini-tag">Loss: <b>{{ u.lostCount }}</b></span>
                      <span class="rpt-mini-tag">Follow-ups: <b>{{ u.followupsCount }}</b></span>
                      <span class="rpt-mini-tag">Top Channel: <b>{{ u.topSourceName }}</b></span>
                    </div>

                    <p class="rpt-insight-note">{{ u.insightText }}</p>

                    <div class="rpt-dossier-foot">
                      <span>
                        <i
                          style="width: 7px; height: 7px; border-radius: 50%; display: inline-block; margin-right: 4px"
                          [style.background]="u.workStatusColor"
                        ></i>
                        {{ u.workStatusName }}
                      </span>
                      <span class="rpt-explore-cta">View Generated Leads →</span>
                    </div>
                  </article>
                }
              </div>
            }

            <!-- Server-Side Pagination -->
            <footer class="rpt-pagination-bar">
              <div class="rpt-page-info">
                <span>
                  @if (d.pagination.total === 0) {
                    Showing 0 users
                  } @else {
                    Showing {{ rangeStart() }}–{{ rangeEnd() }} of {{ d.pagination.total }} users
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
            <h3>Analyzing creation timestamps &amp; user activity...</h3>
            <p>Querying leads.created_at and user contribution history.</p>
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
export class LeadCreationReportComponent implements OnInit {
  private readonly reportsService = inject(ReportsService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly Math = Math;
  readonly periodOptions = REPORT_PERIOD_OPTIONS;
  readonly pageSizeOptions = [6, 9, 12, 18];

  readonly loading = signal(false);
  readonly data = signal<LeadCreationAnalyticsResponse | null>(null);
  readonly period = signal<ReportPeriod>('this_month');
  readonly fromDate = signal('');
  readonly toDate = signal('');
  readonly search = signal('');
  readonly sort = signal('created');
  readonly page = signal(1);
  readonly limit = signal(6);

  readonly hoveredDateIdx = signal<number | null>(null);
  readonly hoveredUserId = signal<number | null>(null);
  readonly drawerContext = signal<DrilldownContext | null>(null);

  readonly animTotalCreated = signal(0);
  readonly animTopCreatorCount = signal(0);
  readonly animPeakCount = signal(0);
  private rafId: number | null = null;

  readonly impulseChart = computed(() => {
    const pts = this.data()?.dateSeries ?? [];
    if (pts.length === 0) {
      return {
        maxY: 0,
        midY: 0,
        totalSpline: '',
        convertedSpline: '',
        points: [],
        labelStep: 1,
      };
    }
    const maxY = Math.max(4, ...pts.map((p) => p.count));
    const midY = Math.round(maxY / 2);
    const xStart = 48;
    const xEnd = 846;
    const yTop = 24;
    const yBottom = 170;
    const spanX = Math.max(1, pts.length - 1);

    const totalMapped = pts.map((raw, i) => {
      const x = pts.length === 1 ? (xStart + xEnd) / 2 : xStart + (i / spanX) * (xEnd - xStart);
      const y = yBottom - (raw.count / maxY) * (yBottom - yTop);
      const convY = yBottom - (raw.convertedCount / maxY) * (yBottom - yTop);
      return {
        x: Number(x.toFixed(2)),
        y: Number(y.toFixed(2)),
        convY: Number(convY.toFixed(2)),
        raw,
      };
    });

    const totalSpline = buildSmoothSpline(totalMapped.map((p) => ({ x: p.x, y: p.y })));
    const convertedSpline = buildSmoothSpline(totalMapped.map((p) => ({ x: p.x, y: p.convY })));
    const labelStep = Math.max(1, Math.ceil(totalMapped.length / 9));

    return {
      maxY,
      midY,
      totalSpline,
      convertedSpline,
      points: totalMapped,
      labelStep,
    };
  });

  readonly hoveredDatePoint = computed(() => {
    const idx = this.hoveredDateIdx();
    if (idx === null) return null;
    return this.impulseChart().points[idx] ?? null;
  });

  readonly orbitRings = computed<OrbitRingItem[]>(() => {
    const list = (this.data()?.topCreatorsOrbit ?? []).slice(0, 5);
    if (list.length === 0) return [];
    const maxCreated = Math.max(1, ...list.map((c) => c.createdCount));
    const radii = [106, 90, 74, 58, 44];

    return list.map((creator, idx) => {
      const r = radii[idx];
      const ratio = creator.createdCount > 0 ? Math.max(0.08, creator.createdCount / maxCreated) : 0.03;
      const startDeg = -135;
      const trackEnd = 135; // 270 deg full track
      const valEnd = startDeg + ratio * 270;
      return {
        creator,
        radius: r,
        color: this.getPaletteColor(idx),
        trackPath: describeStrokeArc(120, 120, r, startDeg, trackEnd),
        valuePath: describeStrokeArc(120, 120, r, startDeg, valEnd),
      };
    });
  });

  readonly hoveredOrbitCreator = computed(() => {
    const id = this.hoveredUserId();
    if (!id) return null;
    return (this.data()?.topCreatorsOrbit ?? []).find((c) => c.userId === id) ?? null;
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

  onSearchChange(val: string): void {
    this.search.set(val);
    this.page.set(1);
    this.reloadAll();
  }

  onSortChange(val: string): void {
    this.sort.set(val);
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
      .getLeadCreationAnalytics({
        period: this.period(),
        fromDate: this.period() === 'custom' ? this.fromDate() || undefined : undefined,
        toDate: this.period() === 'custom' ? this.toDate() || undefined : undefined,
        search: this.search(),
        sort: this.sort(),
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
            res.kpis.totalLeadsCreated,
            res.kpis.topCreatorCount,
            res.kpis.peakDateCount
          );
        },
      });
  }

  openCreatorDrilldown(u: CreatorAnalyticsItem): void {
    this.drawerContext.set({
      dimension: 'creator',
      value: String(u.userId),
      title: `${u.userName}'s Generated Leads`,
      subtitle: `${u.createdCount} leads created · ${u.roleName} (${u.branchName})`,
      period: this.period(),
      fromDate: this.fromDate() || undefined,
      toDate: this.toDate() || undefined,
    });
  }

  openCreatorIdDrilldown(userId: number, userName: string): void {
    this.drawerContext.set({
      dimension: 'creator',
      value: String(userId),
      title: `${userName}'s Generated Leads`,
      subtitle: `Top creator lead records`,
      period: this.period(),
      fromDate: this.fromDate() || undefined,
      toDate: this.toDate() || undefined,
    });
  }

  openDateDrilldown(date: string, label: string): void {
    this.drawerContext.set({
      dimension: 'creationDate',
      value: date,
      title: `Leads Created on ${label}`,
      subtitle: `Filtered by DATE(leads.created_at) = ${date}`,
      period: 'all',
    });
  }

  buildMiniSparkline(vals: number[]): string {
    if (!vals || vals.length === 0) return 'M 2 20 L 82 20';
    const max = Math.max(1, ...vals);
    const span = Math.max(1, vals.length - 1);
    const pts = vals.map((v, i) => ({
      x: 3 + (i / span) * 78,
      y: 20 - (v / max) * 16,
    }));
    return buildSmoothSpline(pts);
  }

  getHeatCellStyle(count: number, maxCount: number): Record<string, string> {
    if (count <= 0 || maxCount <= 0) {
      return {
        background: 'var(--color-surface-subtle)',
        color: 'var(--color-text-faint)',
      };
    }
    const ratio = Math.max(0.18, count / maxCount);
    return {
      background: `color-mix(in srgb, var(--color-primary) ${Math.round(ratio * 78)}%, var(--color-surface-subtle))`,
      borderColor: 'var(--color-primary-border)',
      color: ratio > 0.62 ? '#ffffff' : 'var(--color-text)',
    };
  }

  getPaletteColor(idx: number): string {
    return REPORT_CHART_PALETTE[idx % REPORT_CHART_PALETTE.length];
  }

  getInitials(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  private animateCounters(targetTotal: number, targetTop: number, targetPeak: number): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    const sTotal = this.animTotalCreated();
    const sTop = this.animTopCreatorCount();
    const sPeak = this.animPeakCount();
    const duration = 680;
    const t0 = performance.now();

    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const e = 1 - Math.pow(1 - p, 3);
      this.animTotalCreated.set(Math.round(sTotal + (targetTotal - sTotal) * e));
      this.animTopCreatorCount.set(Math.round(sTop + (targetTop - sTop) * e));
      this.animPeakCount.set(Math.round(sPeak + (targetPeak - sPeak) * e));
      if (p < 1) {
        this.rafId = requestAnimationFrame(step);
      }
    };
    this.rafId = requestAnimationFrame(step);
  }
}
