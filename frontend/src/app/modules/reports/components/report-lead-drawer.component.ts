import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { DebouncedSearchComponent } from '../../../shared/components/debounced-search/debounced-search.component';
import { PaginationMeta } from '../../leads/lead.service';
import {
  DrilldownContext,
  DrilldownLeadCard,
  buildPaginationItems,
} from '../reports.models';
import { ReportsService } from '../reports.service';

@Component({
  selector: 'app-report-lead-drawer',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DebouncedSearchComponent],
  template: `
    @if (context) {
      <div class="rpt-drawer-backdrop" (click)="close()">
        <aside
          class="rpt-drawer-panel"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="context.title"
          (click)="$event.stopPropagation()"
        >
          <header class="rpt-drawer-head">
            <div class="rpt-drawer-titles">
              <span class="rpt-drawer-kicker">Interactive Lead Explorer</span>
              <h2>{{ context.title }}</h2>
              <p>{{ context.subtitle }}</p>
            </div>
            <button
              type="button"
              class="rpt-drawer-close"
              (click)="close()"
              aria-label="Close lead explorer"
            >
              ×
            </button>
          </header>

          <div class="rpt-drawer-summary">
            <span class="rpt-pill-badge">{{ summary().total }} Total Leads</span>
            <span class="rpt-pill-badge amber">{{ summary().activeCount }} Active</span>
            <span class="rpt-pill-badge emerald">
              {{ summary().wonCount + summary().completedCount }} Won / Completed
            </span>
            <span class="rpt-pill-badge rose">{{ summary().lostCount }} Loss</span>
            <span class="rpt-pill-badge violet">{{ summary().avgFollowups }} Avg Follow-ups</span>
          </div>

          <div class="rpt-drawer-controls">
            <app-debounced-search
              placeholder="Search lead, phone, email, stage..."
              [value]="search()"
              (searchChange)="onSearch($event)"
            />

            <div class="rpt-page-info">
              <span>Cards / page</span>
              <select [ngModel]="limit()" (ngModelChange)="onLimitChange($event)">
                @for (sz of pageSizeOptions; track sz) {
                  <option [ngValue]="sz">{{ sz }}</option>
                }
              </select>
            </div>
          </div>

          <div class="rpt-drawer-body">
            @if (loading()) {
              <div class="rpt-empty-box" style="grid-column: 1 / -1">
                <h3>Fetching lead cards...</h3>
                <p>Loading server-paginated records.</p>
              </div>
            } @else if (items().length === 0) {
              <div class="rpt-empty-box" style="grid-column: 1 / -1">
                <h3>No matching leads</h3>
                <p>Try adjusting your search query for this selection.</p>
              </div>
            } @else {
              @for (lead of items(); track lead.id; let idx = $index) {
                <article
                  class="rpt-lead-bento"
                  [style.--idx]="idx"
                  [style.--lead-accent]="getOutcomeColor(lead)"
                >
                  <div class="rpt-lead-top">
                    <div class="rpt-lead-person">
                      <span class="rpt-lead-avatar">{{ getInitials(lead.leadName) }}</span>
                      <div class="rpt-lead-meta">
                        <a [routerLink]="['/leads', lead.id]" (click)="close()">
                          {{ lead.leadName }}
                        </a>
                        <span>{{ formatPhone(lead) }}{{ lead.email ? ' · ' + lead.email : '' }}</span>
                      </div>
                    </div>
                    <span class="rpt-pill-badge" [ngClass]="getOutcomeBadgeClass(lead.outcome)">
                      {{ lead.statusName }}
                    </span>
                  </div>

                  <div class="rpt-lead-tags">
                    <span class="rpt-mini-tag">Source: <b>{{ lead.sourceName }}</b></span>
                    <span class="rpt-mini-tag">By: <b>{{ lead.createdByUserName }}</b></span>
                    <span class="rpt-mini-tag">Owner: <b>{{ lead.assignedToName }}</b></span>
                    @if (lead.followUpCount > 0) {
                      <span class="rpt-mini-tag"><b>{{ lead.followUpCount }}</b> follow-ups</span>
                    }
                  </div>

                  <div class="rpt-lead-foot">
                    <span>Created {{ formatDateTime(lead.createdAt) }}</span>
                    <a
                      [routerLink]="['/leads', lead.id]"
                      class="rpt-explore-cta"
                      style="text-decoration: none"
                      (click)="close()"
                    >
                      Open Profile →
                    </a>
                  </div>
                </article>
              }
            }
          </div>

          <footer class="rpt-drawer-foot">
            <span class="rpt-page-info">
              @if (pagination().total === 0) {
                0 leads
              } @else {
                Showing {{ rangeStart() }}–{{ rangeEnd() }} of {{ pagination().total }} leads
              }
            </span>

            <div class="rpt-page-btns">
              <button
                type="button"
                class="rpt-page-btn"
                [disabled]="page() <= 1 || loading()"
                (click)="goToPage(1)"
                aria-label="First page"
              >
                «
              </button>
              <button
                type="button"
                class="rpt-page-btn"
                [disabled]="page() <= 1 || loading()"
                (click)="goToPage(page() - 1)"
              >
                ‹
              </button>
              @for (p of pageItems(); track $index) {
                @if (p === '...') {
                  <span style="padding: 0 4px; color: var(--color-text-muted)">…</span>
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
                [disabled]="page() >= pagination().totalPages || loading()"
                (click)="goToPage(page() + 1)"
              >
                ›
              </button>
              <button
                type="button"
                class="rpt-page-btn"
                [disabled]="page() >= pagination().totalPages || loading()"
                (click)="goToPage(pagination().totalPages)"
                aria-label="Last page"
              >
                »
              </button>
            </div>
          </footer>
        </aside>
      </div>
    }
  `,
})
export class ReportLeadDrawerComponent implements OnChanges {
  private readonly reportsService = inject(ReportsService);
  private readonly destroyRef = inject(DestroyRef);

  @Input() context: DrilldownContext | null = null;
  @Output() readonly closed = new EventEmitter<void>();

  readonly pageSizeOptions = [6, 8, 12, 24];
  readonly loading = signal(false);
  readonly search = signal('');
  readonly page = signal(1);
  readonly limit = signal(8);
  readonly items = signal<DrilldownLeadCard[]>([]);
  readonly summary = signal({
    total: 0,
    activeCount: 0,
    wonCount: 0,
    completedCount: 0,
    lostCount: 0,
    avgFollowups: 0,
  });
  readonly pagination = signal<PaginationMeta>({
    page: 1,
    limit: 8,
    total: 0,
    totalPages: 1,
  });

  readonly rangeStart = computed(() => {
    const { page, limit, total } = this.pagination();
    return total === 0 ? 0 : (page - 1) * limit + 1;
  });

  readonly rangeEnd = computed(() => {
    const { page, limit, total } = this.pagination();
    return Math.min(page * limit, total);
  });

  readonly pageItems = computed(() =>
    buildPaginationItems(this.page(), this.pagination().totalPages)
  );

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['context'] && this.context) {
      this.search.set('');
      this.page.set(1);
      this.fetchLeads();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.context) this.close();
  }

  close(): void {
    this.closed.emit();
  }

  onSearch(val: string): void {
    this.search.set(val);
    this.page.set(1);
    this.fetchLeads();
  }

  onLimitChange(sz: number): void {
    this.limit.set(Number(sz) || 8);
    this.page.set(1);
    this.fetchLeads();
  }

  goToPage(target: number): void {
    const clamped = Math.min(Math.max(1, target), this.pagination().totalPages);
    if (clamped === this.page()) return;
    this.page.set(clamped);
    this.fetchLeads();
  }

  fetchLeads(): void {
    const ctx = this.context;
    if (!ctx) return;

    this.loading.set(true);
    this.reportsService
      .getDrilldownLeads({
        dimension: ctx.dimension,
        value: ctx.value,
        period: ctx.period,
        fromDate: ctx.fromDate,
        toDate: ctx.toDate,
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
          this.items.set(res.items ?? []);
          this.summary.set(res.summary);
          this.pagination.set(res.pagination);
        },
        error: () => {
          this.items.set([]);
        },
      });
  }

  getInitials(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'L';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  formatPhone(lead: DrilldownLeadCard): string {
    if (!lead.phone) return 'No phone';
    return lead.countryCode ? `${lead.countryCode} ${lead.phone}` : lead.phone;
  }

  formatDateTime(raw: string): string {
    if (!raw) return '—';
    const dt = new Date(raw);
    if (Number.isNaN(dt.getTime())) return raw;
    return dt.toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  getOutcomeBadgeClass(outcome: string): string {
    if (outcome === 'won' || outcome === 'completed') return 'emerald';
    if (outcome === 'loss') return 'rose';
    return 'amber';
  }

  getOutcomeColor(lead: DrilldownLeadCard): string {
    if (lead.outcome === 'won' || lead.outcome === 'completed') return 'var(--color-success)';
    if (lead.outcome === 'loss') return 'var(--color-error)';
    return 'var(--color-primary)';
  }
}
