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
  SourceAnalyticsItem,
  SourceAnalyticsResponse,
  buildPaginationItems,
  buildSmoothSpline,
  describeDonutSector,
} from '../reports.models';
import { ReportsService } from '../reports.service';

interface RosePetal {
  item: SourceAnalyticsItem;
  path: string;
  color: string;
  outerRadius: number;
}

@Component({
  selector: 'app-source-report',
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
      <app-navbar activeId="reports-source" />

      <main class="rpt-main">
        <!-- Hero Bar -->
        <header class="rpt-hero">
          <div class="rpt-title-stack">
            <h1>Source Intelligence Report</h1>
          </div>

          <div class="rpt-toolbar">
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
              title="Refresh analytics"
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
                <span class="rpt-kpi-label">Total Acquired Leads</span>
                <span class="rpt-kpi-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                </span>
              </div>
              <div class="rpt-kpi-value">{{ animTotalLeads() }}</div>
              <div class="rpt-kpi-foot">
                <span>{{ d.kpis.activeLeads }} active pipeline</span>
                <span class="rpt-pill-badge emerald">{{ d.kpis.winRate }}% conversion</span>
              </div>
            </article>

            <article class="rpt-kpi-card" style="--idx: 1">
              <div class="rpt-kpi-head">
                <span class="rpt-kpi-label">Engagement Intensity</span>
                <span class="rpt-kpi-icon violet">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                  </svg>
                </span>
              </div>
              <div class="rpt-kpi-value">{{ animFollowups() }}</div>
              <div class="rpt-kpi-foot">
                <span>{{ d.kpis.avgFollowups }} avg / lead</span>
                <span class="rpt-pill-badge violet">{{ d.kpis.activeSourcesCount }} live channels</span>
              </div>
            </article>
          </section>

          <!-- Row 1 Charts: Nightingale Polar Rose + Multi-Outcome Liquid Capsule Matrix -->
          <section class="rpt-charts-grid-2">
            <!-- Chart 1: Nightingale Polar Rose Radial Burst -->
            <div class="rpt-panel" style="--idx: 1">
              <div class="rpt-panel-head">
                <div class="rpt-panel-titles">
                  <h2>Nightingale Polar Channel Rose</h2>
                  <span>Arc angle reflects share · Petal radius reflects lead magnitude</span>
                </div>
                <span class="rpt-interactive-hint">Click petal to inspect leads</span>
              </div>

              @if (rosePetals().length === 0) {
                <div class="rpt-empty-box">
                  <h3>No channel distribution yet</h3>
                  <p>Capture leads with sources to bloom the polar rose.</p>
                </div>
              } @else {
                <div class="rpt-rose-wrap" (mouseleave)="hoveredSourceKey.set(null)">
                  <div class="rpt-rose-stage">
                    <svg viewBox="0 0 320 320" width="300" height="300">
                      <g class="rpt-orbit-ring">
                        <circle
                          cx="160"
                          cy="160"
                          r="68"
                          fill="none"
                          stroke="var(--color-border)"
                          stroke-dasharray="3 5"
                        />
                        <circle
                          cx="160"
                          cy="160"
                          r="102"
                          fill="none"
                          stroke="var(--color-border)"
                          stroke-dasharray="4 6"
                        />
                        <circle
                          cx="160"
                          cy="160"
                          r="136"
                          fill="none"
                          stroke="var(--color-border)"
                          stroke-dasharray="2 6"
                        />
                      </g>

                      @for (petal of rosePetals(); track petal.item.sourceKey; let idx = $index) {
                        <path
                          class="rpt-rose-petal"
                          [style.--idx]="idx"
                          [class.active]="hoveredSourceKey() === petal.item.sourceKey"
                          [class.dimmed]="
                            hoveredSourceKey() !== null && hoveredSourceKey() !== petal.item.sourceKey
                          "
                          [attr.d]="petal.path"
                          [attr.fill]="petal.color"
                          stroke="var(--color-surface)"
                          stroke-width="2"
                          (mouseenter)="hoveredSourceKey.set(petal.item.sourceKey)"
                          (click)="openSourceDrilldown(petal.item)"
                        />
                      }
                    </svg>

                    <div class="rpt-rose-hud">
                      @if (hoveredPetalItem(); as hov) {
                        <span class="hud-val">{{ hov.totalLeads }}</span>
                        <span class="hud-lbl">{{ hov.sourceName }}</span>
                        <span class="hud-sub">{{ hov.sharePct }}% · {{ hov.winRate }}% win</span>
                      } @else {
                        <span class="hud-val">{{ d.kpis.totalLeads }}</span>
                        <span class="hud-lbl">All Channels</span>
                        <span class="hud-sub">{{ d.kpis.activeSourcesCount }} active</span>
                      }
                    </div>
                  </div>

                  <div class="rpt-legend-cloud">
                    @for (petal of rosePetals(); track petal.item.sourceKey) {
                      <button
                        type="button"
                        class="rpt-legend-chip"
                        [class.active]="hoveredSourceKey() === petal.item.sourceKey"
                        (mouseenter)="hoveredSourceKey.set(petal.item.sourceKey)"
                        (mouseleave)="hoveredSourceKey.set(null)"
                        (click)="openSourceDrilldown(petal.item)"
                      >
                        <i class="dot" [style.background]="petal.color"></i>
                        <span>{{ petal.item.sourceName }}</span>
                        <span class="pct">{{ petal.item.sharePct }}%</span>
                      </button>
                    }
                  </div>
                </div>
              }
            </div>

            <!-- Chart 2: Multi-Outcome Segmented Liquid Capsule Matrix -->
            <div class="rpt-panel" style="--idx: 2">
              <div class="rpt-panel-head">
                <div class="rpt-panel-titles">
                  <h2>Channel Outcome &amp; Conversion Matrix</h2>
                  <span>Active pipeline vs converted vs lost composition per acquisition source</span>
                </div>
                <div class="rpt-filter-chips">
                  <span class="rpt-pill-badge">● Active</span>
                  <span class="rpt-pill-badge emerald">● Converted</span>
                  <span class="rpt-pill-badge rose">● Loss</span>
                </div>
              </div>

              @if (d.chartSources.length === 0) {
                <div class="rpt-empty-box">
                  <h3>No channel records</h3>
                  <p>No active sources found for the selected period.</p>
                </div>
              } @else {
                <div class="rpt-capsule-list">
                  @for (src of d.chartSources.slice(0, 7); track src.sourceKey; let idx = $index) {
                    <div
                      class="rpt-capsule-row"
                      [style.--idx]="idx"
                      [class.active]="hoveredSourceKey() === src.sourceKey"
                      (mouseenter)="hoveredSourceKey.set(src.sourceKey)"
                      (mouseleave)="hoveredSourceKey.set(null)"
                      (click)="openSourceDrilldown(src)"
                    >
                      <div class="rpt-capsule-meta">
                        <span class="name">
                          <i
                            style="width: 9px; height: 9px; border-radius: 50%; display: inline-block"
                            [style.background]="getPaletteColor(idx)"
                          ></i>
                          {{ src.sourceName }}
                        </span>
                        <span class="stats">
                          <b>{{ src.totalLeads }}</b> leads ·
                          <span>{{ src.avgFollowups }} avg F/U</span> ·
                          <span class="rpt-pill-badge emerald">{{ src.winRate }}% conv</span>
                        </span>
                      </div>

                      <div class="rpt-capsule-segments">
                        @if (src.activeLeads > 0) {
                          <div
                            class="seg"
                            [style.width.%]="getRelativeWidth(src.activeLeads, maxSourceVolume())"
                            style="background: var(--color-primary)"
                            [title]="src.activeLeads + ' Active'"
                          ></div>
                        }
                        @if (src.wonLeads + src.completedLeads > 0) {
                          <div
                            class="seg"
                            [style.width.%]="
                              getRelativeWidth(src.wonLeads + src.completedLeads, maxSourceVolume())
                            "
                            style="background: var(--color-success)"
                            [title]="src.wonLeads + src.completedLeads + ' Converted'"
                          ></div>
                        }
                        @if (src.lostLeads > 0) {
                          <div
                            class="seg"
                            [style.width.%]="getRelativeWidth(src.lostLeads, maxSourceVolume())"
                            style="background: var(--color-error)"
                            [title]="src.lostLeads + ' Lost'"
                          ></div>
                        }
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          </section>

          <!-- Chart 3: Smooth Cubic-Bezier Acquisition Velocity Wave -->
          <section class="rpt-panel" style="--idx: 3">
            <div class="rpt-panel-head">
              <div class="rpt-panel-titles">
                <h2>Channel Acquisition Velocity Wave</h2>
                <span>Smooth cubic-bezier intake pulse across lead creation dates</span>
              </div>
              <span class="rpt-interactive-hint">Hover points to inspect daily channel mix</span>
            </div>

            @if (streamGeometry().points.length === 0) {
              <div class="rpt-empty-box">
                <h3>No timeline activity</h3>
                <p>No dated intake records in this window.</p>
              </div>
            } @else {
              <div class="rpt-stream-stage" (mouseleave)="hoveredWaveIdx.set(null)">
                @if (hoveredWavePoint(); as wp) {
                  <div class="rpt-floating-tooltip">
                    <strong>{{ wp.raw.label }} ({{ wp.raw.date }})</strong>
                    <span>Total Intake: <b style="color: var(--color-primary)">{{ wp.raw.total }} leads</b></span>
                    @for (ch of wp.raw.channels; track ch.name) {
                      @if (ch.count > 0) {
                        <span>{{ ch.name }}: <b>{{ ch.count }}</b></span>
                      }
                    }
                  </div>
                }

                <svg viewBox="0 0 860 200" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="srcWaveFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="var(--color-primary)" stop-opacity="0.34" />
                      <stop offset="100%" stop-color="var(--color-primary)" stop-opacity="0.0" />
                    </linearGradient>
                  </defs>

                  <line x1="36" y1="24" x2="842" y2="24" stroke="var(--chart-grid)" stroke-width="1" />
                  <line x1="36" y1="96" x2="842" y2="96" stroke="var(--chart-grid)" stroke-width="1" />
                  <line x1="36" y1="168" x2="842" y2="168" stroke="var(--chart-grid)" stroke-width="1" />

                  <text x="6" y="28" fill="var(--color-text-muted)" font-size="10">
                    {{ streamGeometry().maxY }}
                  </text>
                  <text x="6" y="100" fill="var(--color-text-muted)" font-size="10">
                    {{ streamGeometry().midY }}
                  </text>
                  <text x="6" y="171" fill="var(--color-text-muted)" font-size="10">0</text>

                  <path
                    class="rpt-area-fade"
                    [attr.d]="streamGeometry().areaPath"
                    fill="url(#srcWaveFill)"
                  />

                  <path
                    class="rpt-spline-path"
                    pathLength="100"
                    [attr.d]="streamGeometry().linePath"
                    fill="none"
                    stroke="var(--color-primary)"
                    stroke-width="3"
                    stroke-linecap="round"
                  />

                  @for (pt of streamGeometry().points; track pt.raw.date; let idx = $index) {
                    @if (hoveredWaveIdx() === idx) {
                      <line
                        [attr.x1]="pt.x"
                        y1="18"
                        [attr.x2]="pt.x"
                        y2="170"
                        stroke="var(--color-primary)"
                        stroke-dasharray="3 3"
                        stroke-width="1.4"
                      />
                    }
                    <circle
                      [attr.cx]="pt.x"
                      [attr.cy]="pt.y"
                      [attr.r]="hoveredWaveIdx() === idx ? 6.5 : 4"
                      fill="var(--color-surface)"
                      stroke="var(--color-primary)"
                      stroke-width="2.5"
                      style="cursor: pointer; transition: r 0.18s ease"
                      (mouseenter)="hoveredWaveIdx.set(idx)"
                      (click)="openDateDrilldown(pt.raw.date, pt.raw.label)"
                    />

                    @if (idx % streamGeometry().labelStep === 0 || idx === streamGeometry().points.length - 1) {
                      <text
                        [attr.x]="pt.x"
                        y="190"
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

          <!-- Server-Side Paginated Source Intelligence Bento Cards (NO TABLES!) -->
          <section class="rpt-deck-section">
            <div class="rpt-deck-header">
              <div class="rpt-deck-title">
                <h2>Channel Analytics Dossiers</h2>
                <span class="rpt-pill-badge">{{ d.pagination.total }} Channels</span>
              </div>

              <div class="rpt-deck-controls">
                <app-debounced-search
                  placeholder="Search source channel..."
                  [value]="search()"
                  (searchChange)="onSearchChange($event)"
                />

                <select
                  class="rpt-sort-select"
                  [ngModel]="sort()"
                  (ngModelChange)="onSortChange($event)"
                  aria-label="Sort channels"
                >
                  <option value="volume">Sort: Highest Volume</option>
                  <option value="winRate">Sort: Highest Conversion</option>
                  <option value="followups">Sort: Follow-up Depth</option>
                  <option value="recent">Sort: Latest Activity</option>
                </select>
              </div>
            </div>

            @if (d.items.length === 0) {
              <div class="rpt-empty-box">
                <h3>No matching channels</h3>
                <p>Try clearing your search filter.</p>
              </div>
            } @else {
              <div class="rpt-cards-grid">
                @for (item of d.items; track item.sourceKey; let idx = $index) {
                  <article
                    class="rpt-dossier-card"
                    [style.--idx]="idx"
                    [style.--card-accent]="getPaletteColor(idx)"
                    (click)="openSourceDrilldown(item)"
                  >
                    <div class="rpt-dossier-top">
                      <div class="rpt-identity">
                        <span class="rpt-avatar-badge">{{ getInitials(item.sourceName) }}</span>
                        <div class="rpt-identity-text">
                          <strong>{{ item.sourceName }}</strong>
                          <span>Top Creator: {{ item.topCreatorName }}</span>
                        </div>
                      </div>
                      <div class="rpt-big-metric">
                        <span class="val">{{ item.totalLeads }}</span>
                        <span class="sub">{{ item.sharePct }}% share</span>
                      </div>
                    </div>

                    <div class="rpt-liquid-track">
                      <div
                        class="rpt-liquid-fill"
                        [style.width.%]="Math.max(4, item.sharePct)"
                      ></div>
                    </div>

                    <div class="rpt-mini-metrics">
                      <span class="rpt-mini-tag">Active: <b>{{ item.activeLeads }}</b></span>
                      <span class="rpt-mini-tag">
                        Converted: <b>{{ item.wonLeads + item.completedLeads }}</b> ({{ item.winRate }}%)
                      </span>
                      <span class="rpt-mini-tag">Loss: <b>{{ item.lostLeads }}</b></span>
                      <span class="rpt-mini-tag">Avg F/U: <b>{{ item.avgFollowups }}</b></span>
                    </div>

                    <p class="rpt-insight-note">{{ item.insightText }}</p>

                    <div class="rpt-dossier-foot">
                      <span>
                        {{ item.lastCreatedAt ? 'Latest: ' + formatShortDate(item.lastCreatedAt) : 'No intake yet' }}
                      </span>
                      <span class="rpt-explore-cta">Explore Leads →</span>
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
                    Showing 0 channels
                  } @else {
                    Showing {{ rangeStart() }}–{{ rangeEnd() }} of {{ d.pagination.total }} channels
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
            <h3>Synthesizing channel intelligence...</h3>
            <p>Crunching multi-source acquisition metrics.</p>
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
export class SourceReportComponent implements OnInit {
  private readonly reportsService = inject(ReportsService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly Math = Math;
  readonly periodOptions = REPORT_PERIOD_OPTIONS;
  readonly pageSizeOptions = [6, 9, 12, 18];

  readonly loading = signal(false);
  readonly data = signal<SourceAnalyticsResponse | null>(null);
  readonly period = signal<ReportPeriod>('this_month');
  readonly fromDate = signal('');
  readonly toDate = signal('');
  readonly search = signal('');
  readonly sort = signal('volume');
  readonly page = signal(1);
  readonly limit = signal(6);

  readonly hoveredSourceKey = signal<string | null>(null);
  readonly hoveredWaveIdx = signal<number | null>(null);
  readonly drawerContext = signal<DrilldownContext | null>(null);

  readonly animTotalLeads = signal(0);
  readonly animTopCount = signal(0);
  readonly animFollowups = signal(0);
  private rafId: number | null = null;

  readonly maxSourceVolume = computed(() => {
    const list = this.data()?.chartSources ?? [];
    return Math.max(1, ...list.map((s) => s.totalLeads));
  });

  readonly rosePetals = computed<RosePetal[]>(() => {
    const list = (this.data()?.chartSources ?? []).filter((s) => s.totalLeads > 0);
    if (list.length === 0) return [];
    const total = list.reduce((sum, s) => sum + s.totalLeads, 0) || 1;
    const maxCount = Math.max(1, ...list.map((s) => s.totalLeads));

    // Give each petal a readable minimum sweep while preserving share proportion
    const minAngle = Math.min(24, 240 / list.length);
    const remainingSweep = 360 - minAngle * list.length;
    let cursor = 0;

    return list.map((item, idx) => {
      const sweep = minAngle + (item.totalLeads / total) * remainingSweep;
      const norm = Math.sqrt(item.totalLeads / maxCount);
      const outerRadius = Number((58 + norm * 82).toFixed(1));
      const path = describeDonutSector(160, 160, 50, outerRadius, cursor + 1.1, cursor + sweep - 1.1);
      cursor += sweep;
      return {
        item,
        path,
        color: this.getPaletteColor(idx),
        outerRadius,
      };
    });
  });

  readonly hoveredPetalItem = computed(() => {
    const key = this.hoveredSourceKey();
    if (!key) return null;
    return (this.data()?.chartSources ?? []).find((s) => s.sourceKey === key) ?? null;
  });

  readonly streamGeometry = computed(() => {
    const pts = this.data()?.timeline ?? [];
    if (pts.length === 0) {
      return { maxY: 0, midY: 0, linePath: '', areaPath: '', points: [], labelStep: 1 };
    }
    const maxY = Math.max(4, ...pts.map((p) => p.total));
    const midY = Math.round(maxY / 2);
    const xStart = 42;
    const xEnd = 836;
    const yTop = 24;
    const yBottom = 168;
    const spanX = Math.max(1, pts.length - 1);

    const mapped = pts.map((raw, i) => {
      const x = pts.length === 1 ? (xStart + xEnd) / 2 : xStart + (i / spanX) * (xEnd - xStart);
      const y = yBottom - (raw.total / maxY) * (yBottom - yTop);
      return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), raw };
    });

    const linePath = buildSmoothSpline(mapped);
    const first = mapped[0];
    const last = mapped[mapped.length - 1];
    const areaPath = `${linePath} L ${last.x} ${yBottom} L ${first.x} ${yBottom} Z`;
    const labelStep = Math.max(1, Math.ceil(mapped.length / 8));

    return { maxY, midY, linePath, areaPath, points: mapped, labelStep };
  });

  readonly hoveredWavePoint = computed(() => {
    const idx = this.hoveredWaveIdx();
    if (idx === null) return null;
    return this.streamGeometry().points[idx] ?? null;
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
      .getSourceAnalytics({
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
            res.kpis.totalLeads,
            res.kpis.topSourceCount,
            res.kpis.totalFollowups
          );
        },
      });
  }

  openSourceDrilldown(item: SourceAnalyticsItem): void {
    this.drawerContext.set({
      dimension: 'source',
      value: item.sourceKey,
      title: `${item.sourceName} — Channel Leads`,
      subtitle: `${item.totalLeads} leads (${item.sharePct}% share) · ${item.winRate}% conversion`,
      period: this.period(),
      fromDate: this.period() === 'custom' ? this.fromDate() || undefined : undefined,
      toDate: this.period() === 'custom' ? this.toDate() || undefined : undefined,
    });
  }

  openDateDrilldown(date: string, label: string): void {
    this.drawerContext.set({
      dimension: 'creationDate',
      value: date,
      title: `Leads Acquired on ${label}`,
      subtitle: `All channels created on ${date}`,
      period: 'all',
    });
  }

  getPaletteColor(idx: number): string {
    return REPORT_CHART_PALETTE[idx % REPORT_CHART_PALETTE.length];
  }

  getRelativeWidth(part: number, maxTotal: number): number {
    if (part <= 0 || maxTotal <= 0) return 0;
    return Math.max(3, Number(((part / maxTotal) * 100).toFixed(1)));
  }

  getInitials(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'S';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  formatShortDate(raw: string): string {
    const dt = new Date(raw);
    if (Number.isNaN(dt.getTime())) return raw;
    return dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  }

  private animateCounters(targetTotal: number, targetTop: number, targetFu: number): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    const startTotal = this.animTotalLeads();
    const startTop = this.animTopCount();
    const startFu = this.animFollowups();
    const duration = 680;
    const t0 = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      this.animTotalLeads.set(Math.round(startTotal + (targetTotal - startTotal) * eased));
      this.animTopCount.set(Math.round(startTop + (targetTop - startTop) * eased));
      this.animFollowups.set(Math.round(startFu + (targetFu - startFu) * eased));
      if (progress < 1) {
        this.rafId = requestAnimationFrame(step);
      }
    };
    this.rafId = requestAnimationFrame(step);
  }
}
