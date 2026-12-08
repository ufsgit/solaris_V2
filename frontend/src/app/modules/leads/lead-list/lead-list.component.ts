import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import {
  CalendarEventItem,
  CalendarViewComponent,
} from '../../../shared/components/calendar-view/calendar-view.component';
import { DropdownComponent } from '../../../shared/components/dropdown/dropdown.component';
import { FollowUpModalComponent } from '../follow-up-modal/follow-up-modal.component';
import { Lead, LeadPriority } from '../lead.model';
import { LeadService } from '../lead.service';

@Component({
  selector: 'app-lead-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    FollowUpModalComponent,
    AppNavbarComponent,
    DropdownComponent,
    CalendarViewComponent,
  ],
  template: `
    <div class="um-shell leads-shell">
      <app-navbar activeId="leads" />
      <main class="leads-main">
        <!-- Main Luxury Directory Card -->
        <section class="leads-card">
          <!-- Unified Header + Filter Bar -->
          <header class="leads-header-bar">
            <div class="leads-title-group">
              <h1>Leads</h1>

              <div class="view-switcher" role="tablist" aria-label="View mode">
                <button
                  type="button"
                  role="tab"
                  class="view-switch-btn"
                  [class.active]="viewMode() === 'table'"
                  [attr.aria-selected]="viewMode() === 'table'"
                  (click)="switchViewMode('table')"
                >
                  <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path
                      fill-rule="evenodd"
                      d="M2 4.75A.75.75 0 0 1 2.75 4h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 4.75Zm0 5A.75.75 0 0 1 2.75 9h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 9.75Zm0 5a.75.75 0 0 1 .75-.75h14.5a.75.75 0 0 1 0 1.5H2.75a.75.75 0 0 1-.75-.75Z"
                      clip-rule="evenodd"
                    />
                  </svg>
                  <span>Table</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  class="view-switch-btn"
                  [class.active]="viewMode() === 'calendar'"
                  [attr.aria-selected]="viewMode() === 'calendar'"
                  (click)="switchViewMode('calendar')"
                >
                  <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path
                      fill-rule="evenodd"
                      d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75Z"
                      clip-rule="evenodd"
                    />
                  </svg>
                  <span>Calendar</span>
                </button>
              </div>
            </div>

            <div class="leads-filter-group">
              <div class="leads-search-box">
                <svg class="search-icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fill-rule="evenodd"
                    d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"
                    clip-rule="evenodd"
                  />
                </svg>
                <input
                  type="text"
                  placeholder="Search name, phone, email..."
                  [ngModel]="searchQuery()"
                  (ngModelChange)="onSearchChange($event)"
                  aria-label="Search leads"
                />
                @if (searchQuery()) {
                  <button
                    type="button"
                    class="clear-search-btn"
                    (click)="onSearchChange('')"
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                }
              </div>

              <app-dropdown
                [options]="statusOptions()"
                [value]="selectedStatus()"
                allOptionLabel="All Statuses"
                searchPlaceholder="Search status..."
                ariaLabel="Filter by status"
                (valueChange)="onStatusChange($any($event))"
              />

              <app-dropdown
                [options]="priorityOptions()"
                [value]="selectedPriority()"
                allOptionLabel="All Priorities"
                searchPlaceholder="Search priority..."
                ariaLabel="Filter by priority"
                (valueChange)="onPriorityChange($any($event))"
              />

              @if (searchQuery() || selectedStatus() || selectedPriority()) {
                <button
                  type="button"
                  class="leads-reset-btn"
                  (click)="clearFilters()"
                >
                  Reset
                </button>
              }
            </div>
          </header>

          @if (viewMode() === 'calendar') {
            <app-calendar-view
              [events]="calendarEvents()"
              [loading]="calendarLoading()"
              emptyText="No leads scheduled for this date."
              (monthChange)="onCalendarMonthChange($event)"
              (eventClick)="onCalendarEventClick($event)"
            />
          } @else {
            <!-- Leads Data Table -->
          <div class="table-wrap">
            <table class="users-table">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Created Date</th>
                  <th>Employee</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Follow Up</th>
                  <th class="actions-col">Actions</th>
                </tr>
              </thead>

              <tbody>
                @if (loading()) {
                  <tr>
                    <td colspan="7" class="empty-state-cell">
                      <div class="empty-state">
                        <h3>Loading leads...</h3>
                        <p>Fetching records from the database.</p>
                      </div>
                    </td>
                  </tr>
                } @else if (filteredLeads().length === 0) {
                  <tr>
                    <td colspan="7" class="empty-state-cell">
                      <div class="empty-state">
                        <h3>No leads found</h3>
                        <p>Try adjusting your search/filters or click below to add a new lead.</p>
                        <button type="button" class="primary-pill-btn" (click)="navigateToAddLead()">
                          Add New Lead
                        </button>
                      </div>
                    </td>
                  </tr>
                } @else {
                  @for (lead of filteredLeads(); track lead.id) {
                    <tr class="lead-clickable-row" (click)="openFollowUpModal(lead)">
                      <td (click)="$event.stopPropagation()">
                        <div class="user-cell">
                          <div class="avatar avatar-operator">
                            {{ getInitials(lead.leadName) }}
                          </div>
                          <div class="user-meta">
                            <a [routerLink]="['/leads', lead.id]" class="user-name lead-name-link">
                              {{ lead.leadName }}
                            </a>
                            <span class="user-sub">{{ formatPhone(lead) }}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span class="last-active">{{ formatDisplayDate(lead.createdAt || lead.dateAdded) }}</span>
                      </td>

                      <td>
                        <span class="dept-text">{{ lead.assignedToName || lead.assignedTo || '—' }}</span>
                      </td>

                      <td>
                        <span class="role-badge" [ngClass]="getPriorityBadgeClass(lead.priorityName || lead.priority)">
                          {{ lead.priorityName || lead.priority || '—' }}
                        </span>
                      </td>

                      <td>
                        <div class="status-cell">
                          <span
                            class="lead-status-pill"
                            [class.status-updated]="recentlyUpdatedLeadId() === lead.id"
                            [ngStyle]="getStatusBadgeStyle(lead.color)"
                          >
                            {{ lead.statusName || '—' }}
                          </span>
                          @if (lead.statusTypeName) {
                            <span class="status-type-sub">{{ lead.statusTypeName }}</span>
                          }
                        </div>
                      </td>

                      <td (click)="$event.stopPropagation()">
                        <button
                          type="button"
                          class="follow-up-pill"
                          [class.has-follow]="!!lead.followUpDate || lead.isFollow"
                          title="Click to update follow-up"
                          (click)="openFollowUpModal(lead)"
                        >
                          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                            <path
                              fill-rule="evenodd"
                              d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75Z"
                              clip-rule="evenodd"
                            />
                          </svg>
                          <span>{{ lead.followUpDate ? formatDisplayDate(lead.followUpDate) : (lead.isFollow ? 'Follow Up' : 'Set Date') }}</span>
                        </button>
                      </td>

                      <td class="actions-cell" (click)="$event.stopPropagation()">
                        <a
                          [routerLink]="['/leads', lead.id]"
                          class="action-icon-btn"
                          title="View Lead"
                          aria-label="View Lead"
                        >
                          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                            <path d="M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
                            <path
                              fill-rule="evenodd"
                              d="M.664 10.59a1.651 1.651 0 0 1 0-1.186A10.004 10.004 0 0 1 10 3c4.257 0 7.893 2.66 9.336 6.41.147.381.146.804 0 1.186A10.004 10.004 0 0 1 10 17c-4.257 0-7.893-2.66-9.336-6.41ZM14 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z"
                              clip-rule="evenodd"
                            />
                          </svg>
                        </a>
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>

          <!-- Pagination Footer -->
          <div class="table-footer">
            <div class="footer-left">
              <span class="range-label">
                @if (pagination().total === 0) {
                  Showing 0 leads
                } @else {
                  Showing {{ rangeStart() }}–{{ rangeEnd() }} of {{ pagination().total }} leads
                }
              </span>
              <label class="page-size-control">
                <span>Rows per page</span>
                <select
                  [ngModel]="pageSize()"
                  (ngModelChange)="onPageSizeChange($event)"
                  aria-label="Rows per page"
                >
                  @for (size of pageSizeOptions; track size) {
                    <option [ngValue]="size">{{ size }}</option>
                  }
                </select>
              </label>
            </div>

            <nav class="pagination-controls" aria-label="Lead list pagination">
              <button
                type="button"
                class="page-btn icon-only"
                [disabled]="currentPage() <= 1 || loading()"
                (click)="goToPage(1)"
                title="First page"
                aria-label="First page"
              >
                «
              </button>
              <button
                type="button"
                class="page-btn"
                [disabled]="currentPage() <= 1 || loading()"
                (click)="goToPage(currentPage() - 1)"
              >
                ‹ Prev
              </button>

              @for (item of pageNumbers(); track $index) {
                @if (item === '...') {
                  <span class="page-ellipsis">…</span>
                } @else {
                  <button
                    type="button"
                    class="page-btn page-number"
                    [class.active]="item === currentPage()"
                    [attr.aria-current]="item === currentPage() ? 'page' : null"
                    [disabled]="loading()"
                    (click)="goToPage(+item)"
                  >
                    {{ item }}
                  </button>
                }
              }

              <button
                type="button"
                class="page-btn"
                [disabled]="currentPage() >= pagination().totalPages || loading()"
                (click)="goToPage(currentPage() + 1)"
              >
                Next ›
              </button>
              <button
                type="button"
                class="page-btn icon-only"
                [disabled]="currentPage() >= pagination().totalPages || loading()"
                (click)="goToPage(pagination().totalPages)"
                title="Last page"
                aria-label="Last page"
              >
                »
              </button>
            </nav>
          </div>
          }
        </section>
      </main>

      <app-follow-up-modal
        [isOpen]="followUpModalOpen()"
        [lead]="selectedFollowUpLead()"
        (closed)="closeFollowUpModal()"
        (saved)="onFollowUpSaved($event)"
      ></app-follow-up-modal>
    </div>
  `,
  styles: [
    `
      .leads-shell {
        height: 100vh;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        background:
          radial-gradient(ellipse 75% 32% at 50% 0%, var(--color-primary-glow), transparent),
          var(--color-bg);
        color: var(--color-text);
      }

      .leads-main {
        flex: 1;
        min-height: 0;
        padding: 12px 24px 14px;
        display: flex;
        flex-direction: column;
      }

      .leads-card {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        background: var(--color-surface);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow-card);
        overflow: visible;
      }

      .leads-header-bar {
        position: relative;
        z-index: 20;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        flex-wrap: wrap;
        padding: 10px 20px;
        border-bottom: 1px solid var(--color-border);
        border-top-left-radius: var(--radius-lg);
        border-top-right-radius: var(--radius-lg);
        background: var(--color-surface);
      }

      .leads-title-group {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }

      .leads-title-group h1 {
        margin: 0;
        font-size: 18px;
        font-weight: 700;
        letter-spacing: -0.025em;
        color: var(--color-text);
      }

      .view-switcher {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 3px;
        margin-left: 6px;
        border-radius: var(--radius-pill);
        background: var(--color-surface-subtle);
        border: 1px solid var(--color-border);
      }

      .view-switch-btn {
        height: 26px;
        padding: 0 11px;
        border: none;
        border-radius: var(--radius-pill);
        background: transparent;
        color: var(--color-text-muted);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .view-switch-btn svg {
        width: 13px;
        height: 13px;
      }

      .view-switch-btn:hover:not(.active) {
        color: var(--color-text);
      }

      .view-switch-btn.active {
        background: var(--color-primary);
        color: var(--color-on-primary);
        box-shadow: 0 2px 8px var(--color-primary-ring);
      }

      .leads-total-pill {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 3px 10px;
        border-radius: var(--radius-pill);
        background: var(--color-primary-soft);
        border: 1px solid var(--color-primary-border);
        color: var(--color-primary);
        font-size: 12px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }

      .leads-filter-group {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }

      .leads-search-box {
        position: relative;
        display: flex;
        align-items: center;
        width: 225px;
        transition: width 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .leads-search-box:focus-within {
        width: 270px;
      }

      .leads-search-box .search-icon {
        position: absolute;
        left: 12px;
        width: 15px;
        height: 15px;
        color: var(--color-text-faint);
        pointer-events: none;
        transition: color 0.18s ease;
      }

      .leads-search-box:focus-within .search-icon {
        color: var(--color-primary);
      }

      .leads-search-box input {
        width: 100%;
        height: 34px;
        padding: 0 28px 0 34px;
        border-radius: var(--radius-pill);
        border: 1px solid var(--color-border);
        background: var(--color-surface-subtle);
        color: var(--color-text);
        font-size: 12.5px;
        outline: none;
        transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
      }

      .leads-search-box input::placeholder {
        color: var(--color-text-faint);
      }

      .leads-search-box input:focus {
        background: var(--color-surface);
        border-color: var(--color-primary);
        box-shadow: 0 0 0 3px var(--color-primary-ring);
      }

      .leads-search-box .clear-search-btn {
        position: absolute;
        right: 10px;
        border: none;
        background: transparent;
        color: var(--color-text-muted);
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
        padding: 2px 4px;
      }

      .leads-reset-btn {
        height: 34px;
        padding: 0 13px;
        border-radius: var(--radius-pill);
        border: 1px solid var(--color-border);
        background: var(--color-surface);
        color: var(--color-text-muted);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.16s ease;
      }

      .leads-reset-btn:hover {
        background: var(--color-surface-muted);
        color: var(--color-text);
        border-color: var(--color-border-hover);
      }

      .leads-card .users-table th {
        padding: 7px 12px;
        font-size: 10.5px;
      }

      .leads-card .users-table td {
        padding: 5px 12px;
        font-size: 12px;
      }

      .leads-card .users-table td:first-child {
        padding-left: 18px;
      }

      .leads-card .user-cell {
        gap: 8px;
      }

      .leads-card .avatar {
        width: 26px;
        height: 26px;
        border-radius: 7px;
        font-size: 10.5px;
      }

      .leads-card .user-meta {
        gap: 1px;
      }

      .leads-card .user-sub {
        font-size: 10.5px;
        line-height: 1.15;
      }

      .leads-card .role-badge {
        padding: 2px 8px;
        font-size: 10.5px;
      }

      .leads-card .table-wrap {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        overflow-x: auto;
      }

      .leads-card .table-footer {
        padding: 8px 18px;
        border-bottom-left-radius: var(--radius-lg);
        border-bottom-right-radius: var(--radius-lg);
      }

      .lead-clickable-row {
        cursor: pointer;
      }

      .lead-name-link {
        text-decoration: none;
        color: var(--color-text);
        font-size: 12.5px;
        line-height: 1.2;
        font-weight: 600;
        transition: color 0.16s ease;
      }

      .lead-name-link:hover {
        color: var(--color-primary);
      }

      .status-cell {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        gap: 1px;
      }

      .lead-status-pill {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 2px 8px;
        border-radius: var(--radius-pill);
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.03em;
        text-transform: uppercase;
        border: 1px solid transparent;
        white-space: nowrap;
        transition:
          background-color 0.45s ease,
          color 0.45s ease,
          border-color 0.45s ease,
          transform 0.3s ease;
      }

      .lead-status-pill.status-updated {
        animation: statusColorPulse 0.75s cubic-bezier(0.22, 1, 0.36, 1);
      }

      @keyframes statusColorPulse {
        0% {
          transform: scale(0.9);
          box-shadow: 0 0 0 0 var(--color-primary-ring);
        }
        50% {
          transform: scale(1.12);
          box-shadow: 0 0 0 6px transparent;
        }
        100% {
          transform: scale(1);
          box-shadow: 0 0 0 0 transparent;
        }
      }

      .status-type-sub {
        font-size: 10px;
        line-height: 1.1;
        color: var(--color-text-muted);
      }

      .follow-up-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 8px;
        border-radius: var(--radius-sm);
        border: 1px solid var(--color-border);
        background: var(--color-surface-subtle);
        color: var(--color-text-muted);
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.16s ease;
      }

      .follow-up-pill svg {
        width: 12px;
        height: 12px;
        flex-shrink: 0;
      }

      .follow-up-pill.has-follow {
        background: var(--color-success-soft);
        border-color: transparent;
        color: var(--color-success-text);
      }

      .follow-up-pill:hover {
        border-color: var(--color-primary-border);
        transform: translateY(-1px);
      }

      .action-icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 26px;
        height: 26px;
        border-radius: var(--radius-sm);
        border: 1px solid var(--color-border);
        background: var(--color-surface);
        color: var(--color-text-muted);
        transition: all 0.16s ease;
      }

      .action-icon-btn svg {
        width: 14px;
        height: 14px;
      }

      .action-icon-btn:hover {
        background: var(--color-surface-muted);
        border-color: var(--color-border-hover);
        color: var(--color-primary);
        transform: translateY(-1px);
      }

      @media (max-width: 900px) {
        .leads-main {
          padding: 14px;
        }

        .leads-header-bar {
          padding: 14px 16px;
        }

        .leads-search-box {
          min-width: 100%;
        }
      }
    `,
  ],
})
export class LeadListComponent implements OnInit, OnDestroy {
  private readonly leadService = inject(LeadService);
  private readonly router = inject(Router);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  readonly loading = this.leadService.loading;
  readonly pagination = this.leadService.pagination;
  readonly statusOptions = this.leadService.statusOptions;
  readonly priorityOptions = this.leadService.priorityOptions;
  readonly pageSizeOptions = [5, 10, 15, 20, 50];

  readonly currentPage = signal(1);
  readonly pageSize = signal(15);
  readonly searchQuery = signal('');
  readonly selectedStatus = signal('');
  readonly selectedPriority = signal('');
  readonly viewMode = signal<'table' | 'calendar'>('table');
  readonly calendarYear = signal(new Date().getFullYear());
  readonly calendarMonth = signal(new Date().getMonth() + 1);
  readonly followUpModalOpen = signal(false);
  readonly selectedFollowUpLead = signal<Lead | null>(null);
  readonly recentlyUpdatedLeadId = signal<number | null>(null);

  readonly filteredLeads = this.leadService.leads;
  readonly calendarLoading = this.leadService.calendarLoading;

  readonly calendarEvents = computed<CalendarEventItem[]>(() =>
    this.leadService.calendarLeads().map((lead) => ({
      id: lead.id,
      title: lead.leadName,
      subtitle: this.formatPhone(lead),
      date: lead.followUpDate || lead.createdAt || lead.dateAdded,
      badge: lead.statusName || undefined,
      color: lead.color,
      meta: lead.assignedToName || lead.assignedTo || undefined,
      payload: lead,
    }))
  );

  readonly rangeStart = computed(() => {
    const { page, limit, total } = this.pagination();
    return total === 0 ? 0 : (page - 1) * limit + 1;
  });

  readonly rangeEnd = computed(() => {
    const { page, limit, total } = this.pagination();
    return Math.min(page * limit, total);
  });

  readonly pageNumbers = computed<(number | '...')[]>(() => {
    const total = this.pagination().totalPages;
    const current = Math.min(this.currentPage(), total);
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages: (number | '...')[] = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    if (start > 2) pages.push('...');
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < total - 1) pages.push('...');
    pages.push(total);
    return pages;
  });

  ngOnInit(): void {
    this.fetchLeads();
    this.leadService.loadOptions().subscribe({ error: () => {} });
  }

  ngOnDestroy(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
  }

  fetchLeads(): void {
    this.leadService
      .loadLeads({
        page: this.currentPage(),
        limit: this.pageSize(),
        search: this.searchQuery(),
        status: this.selectedStatus(),
        priority: this.selectedPriority(),
      })
      .subscribe({ error: () => {} });
  }

  fetchCalendarLeads(): void {
    this.leadService
      .loadCalendarLeads({
        year: this.calendarYear(),
        month: this.calendarMonth(),
        search: this.searchQuery(),
        status: this.selectedStatus(),
        priority: this.selectedPriority(),
      })
      .subscribe({ error: () => {} });
  }

  switchViewMode(mode: 'table' | 'calendar'): void {
    if (this.viewMode() === mode) return;
    this.viewMode.set(mode);
    if (mode === 'calendar') {
      this.fetchCalendarLeads();
    }
  }

  onCalendarMonthChange(event: { year: number; month: number }): void {
    this.calendarYear.set(event.year);
    this.calendarMonth.set(event.month);
    this.fetchCalendarLeads();
  }

  private refreshActiveView(): void {
    if (this.viewMode() === 'calendar') {
      this.fetchCalendarLeads();
    } else {
      this.fetchLeads();
    }
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1);
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTimer = setTimeout(() => {
      this.refreshActiveView();
    }, 1000);
  }

  onStatusChange(value: string): void {
    this.selectedStatus.set(value);
    this.currentPage.set(1);
    this.refreshActiveView();
  }

  onPriorityChange(value: string): void {
    this.selectedPriority.set(value);
    this.currentPage.set(1);
    this.refreshActiveView();
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(Number(size) || 15);
    this.currentPage.set(1);
    this.fetchLeads();
  }

  goToPage(page: number): void {
    const totalPages = this.pagination().totalPages;
    const target = Math.min(Math.max(1, page), totalPages);
    if (target === this.currentPage()) return;
    this.currentPage.set(target);
    this.fetchLeads();
  }

  navigateToAddLead(): void {
    void this.router.navigate(['/leads/add']);
  }

  openFollowUpModal(lead: Lead): void {
    this.selectedFollowUpLead.set(lead);
    this.followUpModalOpen.set(true);
  }

  onCalendarEventClick(event: CalendarEventItem): void {
    const leadId = Number(event.id);
    if (!Number.isInteger(leadId) || leadId <= 0) return;
    this.leadService.fetchLeadById(leadId).subscribe({
      next: (fullLead) => {
        if (fullLead) {
          this.openFollowUpModal(fullLead);
        }
      },
      error: () => {},
    });
  }

  closeFollowUpModal(): void {
    this.followUpModalOpen.set(false);
    this.selectedFollowUpLead.set(null);
  }

  onFollowUpSaved(updatedLead?: Lead): void {
    if (updatedLead?.id) {
      this.recentlyUpdatedLeadId.set(updatedLead.id);
      setTimeout(() => {
        if (this.recentlyUpdatedLeadId() === updatedLead.id) {
          this.recentlyUpdatedLeadId.set(null);
        }
      }, 1400);
    }
    this.fetchLeads();
    if (this.viewMode() === 'calendar') {
      this.fetchCalendarLeads();
    }
  }

  clearFilters(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
    }
    this.searchQuery.set('');
    this.selectedStatus.set('');
    this.selectedPriority.set('');
    this.currentPage.set(1);
    this.refreshActiveView();
  }

  getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'L';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  getPriorityBadgeClass(priority: LeadPriority | string): string {
    const value = String(priority ?? '').trim().toLowerCase();
    if (value === 'critical' || value === 'urgent' || value === 'high') {
      return 'role-admin';
    }
    if (value === 'medium') {
      return 'role-manager';
    }
    return 'role-viewer';
  }

  formatPhone(lead: Lead): string {
    const phone = (lead.phone || lead.phoneNumber || '').trim();
    if (!phone) return '—';
    const cc = (lead.countryCode || '').trim();
    return cc ? `${cc} ${phone}` : phone;
  }

  formatDisplayDate(value?: string): string {
    if (!value) return '—';
    const trimmed = String(value).trim();
    if (!trimmed) return '—';

    // Handle d/m/yyyy format from backend dateAdded
    const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
    const dt = dmy
      ? new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]))
      : new Date(trimmed);

    if (Number.isNaN(dt.getTime())) return trimmed;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = String(dt.getDate()).padStart(2, '0');
    return `${day} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
  }

  getStatusBadgeStyle(color?: string): Record<string, string> {
    const raw = (color || '').trim();
    if (!raw || raw.toLowerCase() === '#000000') {
      return {
        backgroundColor: 'var(--color-info-soft)',
        color: 'var(--color-info-text)',
      };
    }
    return {
      backgroundColor: `${raw}20`,
      color: raw,
      borderColor: `${raw}40`,
    };
  }
}
