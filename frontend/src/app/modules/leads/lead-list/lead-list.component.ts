import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import { FollowUpModalComponent } from '../follow-up-modal/follow-up-modal.component';
import { Lead, LeadPriority } from '../lead.model';
import { LeadService } from '../lead.service';

@Component({
  selector: 'app-lead-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FollowUpModalComponent, AppNavbarComponent],
  template: `
    <div class="um-shell">
      <app-navbar activeId="leads" />
      <main class="um-content">
        <!-- Page Heading & Primary CTA -->
        <section class="page-hero">
          <div class="hero-title-row">
            <h1>Lead Management</h1>
            <span class="user-count-badge">
              {{ pagination().total }} {{ pagination().total === 1 ? 'lead' : 'leads' }}
            </span>
          </div>

          <div class="hero-actions">
            <button type="button" class="primary-pill-btn" (click)="navigateToAddLead()">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
              </svg>
              <span>Add New Lead</span>
            </button>
          </div>
        </section>

        <!-- Main Directory Card -->
        <section class="directory-card">
          <!-- Toolbar -->
          <div class="toolbar-top">
            <div class="role-tabs" role="tablist" aria-label="Lead view options">
              <button
                type="button"
                class="role-tab active"
                (click)="clearFilters()"
              >
                All <span class="tab-count">{{ pagination().total }}</span>
              </button>
              <button
                type="button"
                class="role-tab"
                [class.active]="compactColumns()"
                (click)="toggleCompactView()"
              >
                {{ compactColumns() ? 'Compact View' : 'Columns' }}
              </button>
              @if (searchQuery() || selectedStatus() || selectedPriority()) {
                <button
                  type="button"
                  class="role-tab"
                  (click)="clearFilters()"
                >
                  Clear Filters
                </button>
              }
            </div>

            <div class="filter-controls">
              <div class="search-field">
                <svg class="field-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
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

              <select
                class="status-select"
                [ngModel]="selectedStatus()"
                (ngModelChange)="onStatusChange($event)"
                aria-label="Filter by status"
              >
                <option value="">All Statuses</option>
                @for (status of statusOptions(); track status) {
                  <option [value]="status">{{ status }}</option>
                }
              </select>

              <select
                class="status-select"
                [ngModel]="selectedPriority()"
                (ngModelChange)="onPriorityChange($event)"
                aria-label="Filter by priority"
              >
                <option value="">All Priorities</option>
                @for (priority of priorityOptions(); track priority) {
                  <option [value]="priority">{{ priority }}</option>
                }
              </select>
            </div>
          </div>

          <!-- Leads Data Table -->
          <div class="table-wrap">
            <table class="users-table">
              <thead>
                <tr>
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
                    <td [attr.colspan]="compactColumns() ? 3 : 5" class="empty-state-cell">
                      <div class="empty-state">
                        <h3>Loading leads...</h3>
                        <p>Fetching records from the database.</p>
                      </div>
                    </td>
                  </tr>
                } @else if (filteredLeads().length === 0) {
                  <tr>
                    <td [attr.colspan]="compactColumns() ? 3 : 5" class="empty-state-cell">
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
                            <span class="user-sub">
                              {{ lead.email || lead.leadCode }}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span class="dept-text">{{ lead.phoneNumber || '—' }}</span>
                      </td>

                      <td>
                        <span class="role-badge role-operator">
                          {{ lead.statusName || '—' }}
                        </span>
                      </td>

                      @if (!compactColumns()) {
                        <td>
                          <span class="role-badge" [ngClass]="getPriorityBadgeClass(lead.priority)">
                            {{ lead.priority || '—' }}
                          </span>
                        </td>

                        <td>
                          <span class="last-active">{{ lead.dateAdded || '—' }}</span>
                        </td>
                      }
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
        </section>
      </main>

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
      .lead-clickable-row {
        cursor: pointer;
      }
      .lead-name-link {
        text-decoration: none;
        color: inherit;
      }
      .lead-name-link:hover {
        color: #1951fc;
        text-decoration: underline;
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
    this.fetchLeads();
  }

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
}
