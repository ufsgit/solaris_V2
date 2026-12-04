
import { CommonModule } from '@angular/common';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FollowUpModalComponent } from '../follow-up-modal/follow-up-modal.component';
import {
  Lead,
  LeadPriority,
  LeadStatus,
} from '../lead.model';
import { LeadService } from '../lead.service';

@Component({
  selector: 'app-lead-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FollowUpModalComponent, AppNavbarComponent],
  template: `
    <div class="page-shell">
      <app-navbar activeId="leads" />
      <header class="page-toolbar">
        <div class="toolbar-left">
          <div class="title-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <h1>Lead Management</h1>
          <span class="lead-count">
            {{ pagination().total }} leads
          </span>
        </div>

          <div class="toolbar-right">
            <div class="search-wrap">
              <svg viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2"
                aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>

              <input
                type="text"
                placeholder="Search name, phone"
                [ngModel]="searchQuery()"
                (ngModelChange)="onSearchChange($event)"
                aria-label="Search leads"
              />
            </div>

            <select
              class="filter-select"
              [ngModel]="selectedStatus()"
              (ngModelChange)="onStatusChange($event)"
              aria-label="Filter by status"
            >
              <option value="">All Status</option>
              @for (status of statusOptions(); track status) {
                <option [value]="status">{{ status }}</option>
              }
            </select>

            <select
              class="filter-select"
              [ngModel]="selectedPriority()"
              (ngModelChange)="onPriorityChange($event)"
              aria-label="Filter by priority"
            >
              <option value="">All Priority</option>
              @for (priority of priorityOptions(); track priority) {
                <option [value]="priority">{{ priority }}</option>
              }
            </select>

            <button
              type="button"
              class="outline-btn"
              (click)="toggleCompactView()"
            >
              <svg viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="1.8"
                aria-hidden="true">
                <rect x="3" y="4" width="7" height="16" rx="1.5" />
                <rect x="14" y="4" width="7" height="16" rx="1.5" />
              </svg>
              <span>Columns</span>
            </button>

            <button
              type="button"
              class="outline-btn"
              (click)="clearFilters()"
            >
              <svg viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="1.8"
                aria-hidden="true">
                <path d="M3 5h18l-7 8v5l-4 2v-7L3 5z" />
              </svg>
              <span>Filter</span>
            </button>

            <button
              type="button"
              class="primary-btn"
              (click)="navigateToAddLead()"
            >
              + Add Lead
            </button>
          </div>
      </header>

        <div class="table-scroll">
          <table class="leads-table">
            <thead>
              <tr>
                <th class="check-col">
                  <input
                    type="checkbox"
                    [checked]="allSelected()"
                    (change)="toggleSelectAll($event)"
                    aria-label="Select all leads"
                  />
                </th>

                <th>Name</th>
                <th>Phone Number</th>
                <th>Status</th>

                @if (!compactColumns()) {
                  <th>Priority</th>
                  <th>Date Added</th>
                }
              </tr>
            </thead>

            <tbody>
              @if (loading()) {
                <tr>
                  <td
                    [attr.colspan]="compactColumns() ? 4 : 6"
                    class="empty-row"
                  >
                    Loading leads...
                  </td>
                </tr>
              } @else if (filteredLeads().length === 0) {
                <tr>
                  <td
                    [attr.colspan]="compactColumns() ? 4 : 6"
                    class="empty-row"
                  >
                    No leads found. Click
                    <strong>+ Add Lead</strong>
                    to add a new lead.
                  </td>
                </tr>
              } @else {
                @for (lead of filteredLeads(); track lead.id) {
                  <tr class="lead-row" (click)="openFollowUpModal(lead)">
                    <td class="check-col" (click)="$event.stopPropagation()">
                      <input
                        type="checkbox"
                        [checked]="selectedIds().has(lead.id)"
                        (change)="toggleRow(lead.id)"
                        [attr.aria-label]="'Select ' + lead.leadName"
                      />
                    </td>

                    <td (click)="$event.stopPropagation()">
                      <a
                        [routerLink]="['/leads', lead.id]"
                        class="name-cell lead-name"
                      >
                        <span
                          class="avatar"
                          [ngStyle]="getAvatarStyle(lead.id)"
                        >
                          {{ getInitials(lead.leadName) }}
                        </span>

                        <span>
                          {{ lead.leadName }}
                        </span>
                      </a>
                    </td>

                    <td class="muted-cell">
                      {{ lead.phoneNumber }}
                    </td>

                  <td>
  <span
    class="status-chip"
    [ngClass]="getStatusClass(lead.statusName)"
    [attr.title]="lead.statusName"
  >
    {{ lead.statusName }}
  </span>
</td>

                    @if (!compactColumns()) {
                     <td>
  <span
    class="priority-chip"
    [ngClass]="getPriorityClass(lead.priority)"
                        [attr.title]="lead.priority"
  >
    {{ lead.priority }}
  </span>
</td>

                      <td class="muted-cell">
                        {{ lead.dateAdded }}
                      </td>
                    }
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>

        <footer class="pagination-bar">
          <div class="pagination-info">
            <span>
              @if (pagination().total === 0) {
                Showing 0 of 0 leads
              } @else {
                Showing {{ rangeStart() }}–{{ rangeEnd() }} of {{ pagination().total }} leads
              }
            </span>

            <label class="page-size-label">
              <span>Rows:</span>
              <select
                class="page-size-select"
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

          <div class="pagination-controls">
            <button
              type="button"
              class="page-btn"
              [disabled]="currentPage() <= 1 || loading()"
              (click)="goToPage(currentPage() - 1)"
            >
              Previous
            </button>

            @for (p of visiblePages(); track p) {
              <button
                type="button"
                class="page-btn page-num"
                [class.active]="p === currentPage()"
                [disabled]="loading()"
                (click)="goToPage(p)"
              >
                {{ p }}
              </button>
            }

            <button
              type="button"
              class="page-btn"
              [disabled]="currentPage() >= pagination().totalPages || loading()"
              (click)="goToPage(currentPage() + 1)"
            >
              Next
            </button>
          </div>
        </footer>

      <app-follow-up-modal
        [isOpen]="followUpModalOpen()"
        [lead]="selectedFollowUpLead()"
        (closed)="closeFollowUpModal()"
        (saved)="onFollowUpSaved()"
      ></app-follow-up-modal>
    </div>
  `,

  styles: [
    `
      .page-shell {
        min-height: 100vh;
        width: 100%;
        background: #ffffff;
        padding: 0.85rem 1.25rem;
        color: #0f172a;
        display: flex;
        flex-direction: column;
      }
      .page-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding-bottom: 0.75rem;
        border-bottom: 1px solid #f1f5f9;
        flex-wrap: wrap;
      }
      .toolbar-left {
        display: flex;
        align-items: center;
        gap: 0.55rem;
      }
      .title-icon {
        width: 28px;
        height: 28px;
        border-radius: 7px;
        background: #4f46e5;
        color: #ffffff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .title-icon svg {
        width: 15px;
        height: 15px;
      }
      .toolbar-left h1 {
        margin: 0;
        font-size: 0.98rem;
        font-weight: 700;
        letter-spacing: -0.01em;
      }
      .lead-count {
        font-size: 0.68rem;
        font-weight: 600;
        color: #4f46e5;
        background: #eef2ff;
        padding: 0.12rem 0.48rem;
        border-radius: 9999px;
      }
      .toolbar-right {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        flex-wrap: wrap;
      }
      .filter-select,
      .outline-btn {
        height: 30px;
        padding: 0 0.6rem;
        border: 1px solid #e2e8f0;
        border-radius: 6px;
        background: #ffffff;
        color: #334155;
        font-size: 0.74rem;
        font-weight: 500;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
      }
      .filter-select:hover,
      .outline-btn:hover {
        background: #f8fafc;
        border-color: #cbd5e1;
      }
      .outline-btn svg {
        width: 12px;
        height: 12px;
        color: #64748b;
      }
      .primary-btn {
        height: 30px;
        padding: 0 0.8rem;
        border: none;
        border-radius: 6px;
        background: #4f46e5;
        color: #ffffff;
        font-size: 0.74rem;
        font-weight: 600;
        cursor: pointer;
      }
      .primary-btn:hover {
        background: #4338ca;
      }
      .search-wrap {
        position: relative;
        width: 210px;
      }
      .search-wrap svg {
        position: absolute;
        left: 0.55rem;
        top: 50%;
        transform: translateY(-50%);
        width: 12px;
        height: 12px;
        color: #94a3b8;
      }
      .search-wrap input {
        width: 100%;
        height: 30px;
        padding: 0 0.6rem 0 1.75rem;
        border: 1px solid #e2e8f0;
        border-radius: 6px;
        font-size: 0.74rem;
        color: #0f172a;
        outline: none;
      }
      .search-wrap input:focus {
        border-color: #4f46e5;
      }
      .table-scroll {
        overflow-x: auto;
      }
      .leads-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.75rem;
        white-space: nowrap;
      }
      th,
      td {
        padding: 0.44rem 0.7rem;
        text-align: left;
        border-bottom: 1px solid #f1f5f9;
        vertical-align: middle;
      }
      th {
        font-size: 0.66rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: #64748b;
        background: #f8fafc;
      }
      .lead-row {
        cursor: pointer;
      }
      tbody tr:hover {
        background: #f8fafc;
      }
      .check-col {
        width: 34px;
        text-align: center;
      }
      .check-col input {
        width: 13px;
        height: 13px;
        accent-color: #4f46e5;
        cursor: pointer;
      }
      .muted-cell {
        color: #475569;
        font-size: 0.74rem;
      }
      .name-cell {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
      }
      .avatar {
        width: 24px;
        height: 24px;
        border-radius: 6px;
        font-size: 0.63rem;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .lead-name {
        font-size: 0.76rem;
        font-weight: 600;
        color: #0f172a;
        text-decoration: none;
      }
      .lead-name:hover {
        color: #4f46e5;
      }
      .status-chip,
      .priority-chip {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 20px;
        padding: 0 0.48rem;
        border-radius: 5px;
        font-size: 0.63rem;
        font-weight: 700;
        letter-spacing: 0.03em;
        text-transform: uppercase;
        line-height: 1;
      }
      .st-default,
      .pr-default {
        color: #475569;
        background: #f1f5f9;
      }
      .st-new {
        color: #be185d;
        background: #fce7f3;
      }
      .st-contacted {
        color: #047857;
        background: #d1fae5;
      }
      .st-qualified {
        color: #a16207;
        background: #fef9c3;
      }
      .st-negotiating {
        color: #c2410c;
        background: #ffedd5;
      }
      .st-proposal {
        color: #6d28d9;
        background: #ede9fe;
      }
      .st-hold {
        color: #475569;
        background: #f1f5f9;
      }
      .st-lost {
        color: #b91c1c;
        background: #fee2e2;
      }
      .st-sold {
        color: #15803d;
        background: #dcfce7;
      }
      .pr-critical {
        color: #b91c1c;
        background: #fee2e2;
      }
      .pr-high {
        color: #c2410c;
        background: #ffedd5;
      }
      .pr-medium {
        color: #1d4ed8;
        background: #dbeafe;
      }
      .pr-low {
        color: #475569;
        background: #f1f5f9;
      }
      .empty-row {
        text-align: center;
        padding: 2rem 1rem;
        color: #64748b;
      }
      .pagination-bar {
        margin-top: auto;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.65rem 0 0;
        border-top: 1px solid #f1f5f9;
        font-size: 0.74rem;
        color: #64748b;
        flex-wrap: wrap;
      }
      .pagination-info,
      .pagination-controls,
      .page-size-label {
        display: flex;
        align-items: center;
        gap: 0.4rem;
      }
      .page-size-select,
      .page-btn {
        height: 27px;
        padding: 0 0.55rem;
        border: 1px solid #e2e8f0;
        border-radius: 5px;
        background: #ffffff;
        color: #334155;
        font-size: 0.73rem;
        font-weight: 500;
        cursor: pointer;
      }
      .page-btn:hover:not(:disabled) {
        background: #f8fafc;
        border-color: #cbd5e1;
      }
      .page-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .page-num.active {
        background: #4f46e5;
        border-color: #4f46e5;
        color: #ffffff;
      }
      @media (max-width: 768px) {
        .page-shell {
          padding: 0.75rem;
        }
        .search-wrap,
        .toolbar-right {
          width: 100%;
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
  readonly pageSizeOptions = [5, 10, 20, 50];

  readonly currentPage = signal(1);
  readonly pageSize = signal(10);
  readonly searchQuery = signal('');
  readonly selectedStatus = signal('');
  readonly selectedPriority = signal('');
  readonly compactColumns = signal(false);
  readonly selectedIds = signal<Set<number>>(new Set());
  readonly followUpModalOpen = signal(false);
  readonly selectedFollowUpLead = signal<Lead | null>(null);

  readonly filteredLeads = this.leadService.leads;

  readonly rangeStart = computed(() => {
    const { page, limit, total } = this.pagination();
    return total === 0 ? 0 : (page - 1) * limit + 1;
  });

  readonly rangeEnd = computed(() => {
    const { page, limit, total } = this.pagination();
    return Math.min(page * limit, total);
  });

  readonly visiblePages = computed(() => {
    const total = this.pagination().totalPages;
    const current = this.currentPage();
    const start = Math.max(1, current - 2);
    const end = Math.min(total, start + 4);
    const adjustedStart = Math.max(1, end - 4);
    const pages: number[] = [];
    for (let i = adjustedStart; i <= end; i++) {
      pages.push(i);
    }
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

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1);
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTimer = setTimeout(() => {
      this.fetchLeads();
    }, 250);
  }

  onStatusChange(value: string): void {
    this.selectedStatus.set(value);
    this.currentPage.set(1);
    this.fetchLeads();
  }

  onPriorityChange(value: string): void {
    this.selectedPriority.set(value);
    this.currentPage.set(1);
    this.fetchLeads();
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(Number(size) || 10);
    this.currentPage.set(1);
    this.fetchLeads();
  }

  goToPage(page: number): void {
    const totalPages = this.pagination().totalPages;
    const target = Math.min(Math.max(1, page), totalPages);
    if (target === this.currentPage()) return;
    this.currentPage.set(target);
    this.selectedIds.set(new Set());
    this.fetchLeads();
  }

  readonly allSelected = computed(() => {
    const list = this.filteredLeads();
    const ids = this.selectedIds();

    return list.length > 0 && list.every((l) => ids.has(l.id));
  });

  navigateToAddLead(): void {
    void this.router.navigate(['/leads/add']);
  }

  openFollowUpModal(lead: Lead): void {
    this.selectedFollowUpLead.set(lead);
    this.followUpModalOpen.set(true);
  }

  closeFollowUpModal(): void {
    this.followUpModalOpen.set(false);
    this.selectedFollowUpLead.set(null);
  }

  onFollowUpSaved(): void {
    this.fetchLeads();
  }

  toggleCompactView(): void {
    this.compactColumns.update((v) => !v);
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.selectedStatus.set('');
    this.selectedPriority.set('');
    this.currentPage.set(1);
    this.fetchLeads();
  }

  toggleSelectAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;

    if (!checked) {
      this.selectedIds.set(new Set());
      return;
    }

    this.selectedIds.set(
      new Set(this.filteredLeads().map((l) => l.id))
    );
  }

  toggleRow(id: number): void {
    const next = new Set(this.selectedIds());

    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }

    this.selectedIds.set(next);
  }

  getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);

    if (parts.length === 0) return 'L';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

    return (
      parts[0][0] + parts[parts.length - 1][0]
    ).toUpperCase();
  }

  getAvatarStyle(id: number): Record<string, string> {
    const palettes = [
      { background: '#eef2ff', color: '#4f46e5' },
      { background: '#fce7f3', color: '#be185d' },
      { background: '#dcfce7', color: '#047857' },
      { background: '#ffedd5', color: '#c2410c' },
      { background: '#e0f2fe', color: '#0369a1' },
      { background: '#f3e8ff', color: '#6d28d9' },
    ];
    return palettes[id % palettes.length];
  }

  getStatusClass(status: LeadStatus | string): string {
    const value = String(status ?? '').trim().toLowerCase();

    const map: Record<string, string> = {
      new: 'st-new',
      'new lead': 'st-new',
      contacted: 'st-contacted',
      interested: 'st-contacted',
      intersted: 'st-contacted',
      qualified: 'st-qualified',
      'follow up': 'st-qualified',
      negotiating: 'st-negotiating',
      'meeting scheduled': 'st-proposal',
      'proposal sent': 'st-proposal',
      pending: 'st-proposal',
      'on hold': 'st-hold',
      'not responding': 'st-proposal',
      'not interested': 'st-lost',
      'closed lost': 'st-lost',
      lost: 'st-lost',
      converted: 'st-sold',
      sold: 'st-sold',
    };

    return map[value] || 'st-default';
  }

  getPriorityClass(priority: LeadPriority | string): string {
    const value = String(priority ?? '').trim().toLowerCase();

    const map: Record<string, string> = {
      critical: 'pr-critical',
      urgent: 'pr-critical',
      high: 'pr-high',
      medium: 'pr-medium',
      normal: 'pr-low',
      low: 'pr-low',
    };

    return map[value] || 'pr-default';
  }
}
