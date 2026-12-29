import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import autoAnimate from '@formkit/auto-animate';
import gsap from 'gsap';
import { Subscription } from 'rxjs';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import { AuthService } from '../../../services/auth.service';
import { ChatbotSocketService } from '../../chatbot/services/chatbot-socket.service';
import { ChatChannel, SocketMessageEvent } from '../../chatbot/services/chatbot.models';
import { LeadChatbotService, LeadUnreadSummary } from '../lead-chatbot.service';
import { LeadChatTabComponent } from '../lead-detail/tabs/lead-chat-tab/lead-chat-tab.component';
import {
  CalendarEventItem,
  CalendarViewComponent,
} from '../../../shared/components/calendar-view/calendar-view.component';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal/confirm-modal.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';
import { DebouncedSearchComponent } from '../../../shared/components/debounced-search/debounced-search.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { PageInitionComponent } from '../../../shared/components/page-inition/page-inition.component';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import { FollowUpModalComponent } from '../follow-up-modal/follow-up-modal.component';
import { Lead, LeadPriority } from '../lead.model';
import { LeadService } from '../lead.service';
import { ApiService } from '../../../services/api.service';
import { LeadTitleCasePipe } from '../../../shared/pipes/lead-title-case.pipe';
import { FormatPhonePipe } from '../../../shared/pipes/format-phone.pipe';

@Component({
  selector: 'app-lead-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    FollowUpModalComponent,
    AppNavbarComponent,
    DebouncedSearchComponent,
    CalendarViewComponent,
    ConfirmModalComponent,
    DropdownComponent,
    PageInitionComponent,
    DataTableComponent,
    ActionButtonComponent,
    LeadChatTabComponent,
    LeadTitleCasePipe,
    FormatPhonePipe,
  ],
  template: `
    <div class="um-shell leads-shell">
      <app-navbar activeId="leads" />
      <main class="leads-main">
        <!-- Main macOS Window Card -->
        <section class="leads-card mac-window">
          <!-- Unified macOS Toolbar -->
          <header class="leads-header-bar mac-toolbar">
            <div class="leads-title-group">
              <div class="leads-title-icon" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3.465 14.493a1.23 1.23 0 0 0 .41 1.412A9.957 9.957 0 0 0 10 18c2.31 0 4.438-.784 6.131-2.1.43-.333.604-.903.408-1.41a7.002 7.002 0 0 0-13.074.003Z" />
                </svg>
              </div>
              <h1>Leads</h1>

              <div class="view-switcher" role="tablist" aria-label="View mode">
                <span class="view-switch-indicator" [class.is-calendar]="viewMode() === 'calendar'" aria-hidden="true"></span>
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
                <app-debounced-search
                  placeholder="Search name, phone, email..."
                  [value]="searchQuery()"
                  (searchChange)="onSearchChange($event)"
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
                type="lead_status"
                placeholder="All Statuses"
                [selectedItems]="selectedStatusItems()"
                (selectionChange)="onStatusDropdownChange($event)"
              />

              <app-dropdown
                type="priority"
                placeholder="All Priorities"
                [selectedItems]="selectedPriorityItems()"
                (selectionChange)="onPriorityDropdownChange($event)"
              />

              @if (searchQuery() || selectedStatus() || selectedPriority()) {
                <app-action-button
                  label="Reset"
                  variant="secondary"
                  size="sm"
                  [fullWidth]="false"
                  (pressed)="clearFilters()"
                ></app-action-button>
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
          <div class="table-wrap" #tableWrap>
            <div class="leads-light-beam" #lightBeam aria-hidden="true"></div>
            <app-data-table [showPagination]="false">
            <table class="users-table">
              <thead>
                <tr>
                  <th class="select-col">
                    <button
                      type="button"
                      class="lead-checkbox"
                      [class.checked]="allVisibleSelected()"
                      [class.indeterminate]="someVisibleSelected()"
                      (click)="toggleSelectAll()"
                      aria-label="Select all visible leads"
                    >
                      @if (allVisibleSelected()) {
                        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                          <path d="M12.207 4.793a1 1 0 0 1 0 1.414l-5 5a1 1 0 0 1-1.414 0l-2-2a1 1 0 0 1 1.414-1.414L6.5 9.086l4.293-4.293a1 1 0 0 1 1.414 0Z"/>
                        </svg>
                      } @else if (someVisibleSelected()) {
                        <span class="indeterminate-bar"></span>
                      }
                    </button>
                  </th>
                  <th>Lead</th>
                  <th>Created Date</th>
                  <th>Employee</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Follow Up</th>
                  <th class="actions-col">Actions</th>
                </tr>
              </thead>

              <tbody #leadsTbody>
                @if (loading()) {
                  <tr>
                    <td colspan="8" class="empty-state-cell">
                      <div class="empty-state">
                        <h3>Loading leads...</h3>
                        <p>Fetching records from the database.</p>
                      </div>
                    </td>
                  </tr>
                } @else if (filteredLeads().length === 0) {
                  <tr>
                    <td colspan="8" class="empty-state-cell">
                      <div class="empty-state">
                        <h3>No leads found</h3>
                        <p>Try adjusting your search/filters or click below to add a new lead.</p>
                        <app-action-button
                          label="Add New Lead"
                          variant="primary"
                          [fullWidth]="false"
                          (pressed)="navigateToAddLead()"
                        ></app-action-button>
                      </div>
                    </td>
                  </tr>
                } @else {
                  @for (lead of filteredLeads(); track lead.id) {
                    <tr
                      class="lead-clickable-row"
                      [style.--row-index]="$index"
                      [class.row-updated]="recentlyUpdatedLeadId() === lead.id"
                      [class.row-selected]="isLeadSelected(lead.id)"
                      (pointerenter)="onRowPointerEnter(lead)"
                      (click)="openFollowUpModal(lead)"
                    >
                      <td class="select-col" (click)="$event.stopPropagation()">
                        <button
                          type="button"
                          class="lead-checkbox"
                          [class.checked]="isLeadSelected(lead.id)"
                          (pointerdown)="onRowSelectionPointerDown(lead, $event)"
                          [attr.aria-label]="'Select ' + lead.leadName"
                        >
                          @if (isLeadSelected(lead.id)) {
                            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                              <path d="M12.207 4.793a1 1 0 0 1 0 1.414l-5 5a1 1 0 0 1-1.414 0l-2-2a1 1 0 0 1 1.414-1.414L6.5 9.086l4.293-4.293a1 1 0 0 1 1.414 0Z"/>
                            </svg>
                          }
                        </button>
                      </td>
                      <td (click)="$event.stopPropagation()">
                        <div class="user-cell">
                          <div class="avatar avatar-operator" [style.background]="getAvatarGradient(lead.leadName)">
                            {{ getInitials(lead.leadName) }}
                          </div>
                          <div class="user-meta">
                            <a [routerLink]="['/leads', lead.id]" class="user-name lead-name-link">
                              {{ lead.leadName | leadTitleCase }}
                            </a>
                            <span class="user-sub tabular-nums">{{ lead.phone | formatPhone:lead.countryCode }}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span class="last-active tabular-nums">{{ formatDisplayDate(lead.createdAt || lead.dateAdded) }}</span>
                      </td>

                      <td>
                        <span class="dept-text">{{ lead.assignedToName || lead.assignedTo || '—' }}</span>
                      </td>

                      <td>
                        <span
                          class="role-badge"
                          [class.priority-empty]="!(lead.priorityName || lead.priority)"
                          [ngClass]="getPriorityBadgeClass(lead.priorityName || lead.priority)"
                        >
                          <span class="priority-dot" aria-hidden="true"></span>
                          <span>{{ lead.priorityName || lead.priority || '—' }}</span>
                        </span>
                      </td>

                      <td>
                        <div class="status-cell">
                          <span
                            class="lead-status-pill"
                            [class.status-updated]="recentlyUpdatedLeadId() === lead.id"
                            [ngStyle]="getStatusBadgeStyle(previousLeadStatus()?.id === lead.id ? previousLeadStatus()?.color : lead.color)"
                          >
                            <span class="status-dot" aria-hidden="true"></span>
                            <span class="lead-status-label">
                              {{ previousLeadStatus()?.id === lead.id ? (previousLeadStatus()?.statusName || '—') : (lead.statusName || '—') }}
                            </span>
                          </span>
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
                        <div class="lead-row-actions">
                          <button
                            type="button"
                            class="action-icon-btn lead-chat-trigger"
                            [class.has-unread]="(unreadMap()[lead.id]?.totalUnread || 0) > 0"
                            [title]="(unreadMap()[lead.id]?.totalUnread || 0) > 0 ? 'Open Lead Chat (' + unreadMap()[lead.id]?.totalUnread + ' unread)' : 'Open Lead Chat'"
                            aria-label="Open Lead Chat"
                            (click)="openLeadChatDrawer(lead)"
                          >
                            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                              <path
                                fill-rule="evenodd"
                                d="M2 5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H8.414l-3.707 3.707A1 1 0 0 1 3 18v-3a3 3 0 0 1-1-2.236V5Z"
                                clip-rule="evenodd"
                              />
                            </svg>
                            @if ((unreadMap()[lead.id]?.totalUnread || 0) > 0) {
                              <span class="lead-chat-count">{{ unreadMap()[lead.id]?.totalUnread }}</span>
                            }
                          </button>

                          <div class="action-menu-wrap" [class.is-open]="openActionLeadId() === lead.id">
                          <button
                            type="button"
                            class="action-icon-btn action-menu-trigger"
                            [class.open]="openActionLeadId() === lead.id"
                            [attr.aria-expanded]="openActionLeadId() === lead.id"
                            aria-haspopup="menu"
                            aria-label="Lead actions"
                            (click)="toggleActionMenu(lead.id, $event)"
                          >
                            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                              <path d="M10 3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM10 8.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM11.5 15.5a1.5 1.5 0 1 0-3 0 1.5 1.5 0 0 0 3 0Z" />
                            </svg>
                          </button>

                          <div
                            class="action-menu-popover"
                            [class.open]="openActionLeadId() === lead.id"
                            [class.open-up]="$index >= filteredLeads().length - 3"
                            role="menu"
                            [attr.aria-hidden]="openActionLeadId() !== lead.id"
                          >
                            <button
                              type="button"
                              class="action-menu-item"
                              role="menuitem"
                              [style.--item-index]="0"
                              (click)="viewLeadProfile(lead)"
                            >
                              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                <path d="M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
                                <path
                                  fill-rule="evenodd"
                                  d="M.664 10.59a1.651 1.651 0 0 1 0-1.186A10.004 10.004 0 0 1 10 3c4.257 0 7.893 2.66 9.336 6.41.147.381.146.804 0 1.186A10.004 10.004 0 0 1 10 17c-4.257 0-7.893-2.66-9.336-6.41ZM14 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z"
                                  clip-rule="evenodd"
                                />
                              </svg>
                              <span>Profile</span>
                            </button>

                            <button
                              type="button"
                              class="action-menu-item"
                              role="menuitem"
                              [style.--item-index]="1"
                              (click)="editLead(lead)"
                            >
                              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                <path d="m5.433 13.917 1.262-3.155A4 4 0 0 1 7.58 9.42l6.92-6.918a2.121 2.121 0 0 1 3 3l-6.92 6.918c-.383.383-.84.685-1.343.886l-3.154 1.262a.5.5 0 0 1-.65-.65Z" />
                                <path d="M3.5 5.75c0-.69.56-1.25 1.25-1.25H10A.75.75 0 0 0 10 3H4.75A2.75 2.75 0 0 0 2 5.75v9.5A2.75 2.75 0 0 0 4.75 18h9.5A2.75 2.75 0 0 0 17 15.25V10a.75.75 0 0 0-1.5 0v5.25c0 .69-.56 1.25-1.25 1.25h-9.5c-.69 0-1.25-.56-1.25-1.25v-9.5Z" />
                              </svg>
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              class="action-menu-item is-danger"
                              role="menuitem"
                              [style.--item-index]="2"
                              (click)="requestDeleteLead(lead)"
                            >
                              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                <path
                                  fill-rule="evenodd"
                                  d="M8.75 1A2.75 2.75 0 0 0 6 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 1 0 .23 1.482l.149-.022.841 10.518A2.75 2.75 0 0 0 7.596 19h4.807a2.75 2.75 0 0 0 2.742-2.53l.841-10.52.149.023a.75.75 0 0 0 .23-1.482A41.03 41.03 0 0 0 14 4.193V3.75A2.75 2.75 0 0 0 11.25 1h-2.5ZM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4ZM8.58 7.72a.75.75 0 0 0-1.5.06l.3 7.5a.75.75 0 1 0 1.5-.06l-.3-7.5Zm4.34.06a.75.75 0 1 0-1.5-.06l-.3 7.5a.75.75 0 1 0 1.5.06l.3-7.5Z"
                                  clip-rule="evenodd"
                                />
                              </svg>
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                        </div>
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
            </app-data-table>
          </div>

          <!-- Pagination Footer -->
          <app-page-inition
            [page]="currentPage()"
            [limit]="pageSize()"
            [total]="pagination().total"
            [totalPages]="pagination().totalPages"
            [pageSizeOptions]="pageSizeOptions"
            (pageChange)="goToPage($event)"
            (pageSizeChange)="onPageSizeChange($event)"
          />
          }
        </section>

        @if (selectedCount() > 0) {
          <div class="bulk-selection-bar" role="region" aria-label="Bulk selection actions">
            <span class="bulk-count-pill">
              <span class="bulk-count-dot"></span>
              {{ selectedCount() }} selected
            </span>
            <div class="bulk-bar-divider"></div>
            <button type="button" class="bulk-bar-btn" (click)="clearSelection()">
              Clear
            </button>
            <button
              type="button"
              class="bulk-bar-btn is-danger"
              [disabled]="bulkDeleting()"
              (click)="bulkDeleteSelected()"
            >
              {{ bulkDeleting() ? 'Deleting...' : 'Delete' }}
            </button>
          </div>
        }
      </main>

      <app-follow-up-modal
        [isOpen]="followUpModalOpen()"
        [lead]="selectedFollowUpLead()"
        (closed)="closeFollowUpModal()"
        (saved)="onFollowUpSaved($event)"
      ></app-follow-up-modal>

      <app-confirm-modal
        [open]="!!leadPendingDelete()"
        title="Delete Lead"
        [message]="'Are you sure you want to delete ' + (leadPendingDelete()?.leadName || 'this lead') + '?'"
        confirmLabel="Delete"
        [loading]="deletingLead()"
        (confirm)="confirmDeleteLead()"
        (cancel)="cancelDeleteLead()"
      />

      <!-- In-Page Lead Chat Drawer -->
      @if (chatDrawerLead(); as chatLead) {
        <div class="lead-chat-backdrop" (click)="closeLeadChatDrawer()">
          <div class="lead-chat-drawer" (click)="$event.stopPropagation()">
            <div class="lead-chat-drawer-head">
              <div class="lead-chat-identity">
                <div class="lead-chat-avatar">{{ getInitials(chatLead.leadName) }}</div>
                <div>
                  <h3>{{ chatLead.leadName }}</h3>
                  <span class="user-sub">{{ formatPhone(chatLead) }}</span>
                </div>
              </div>
              <button type="button" class="lead-chat-close" (click)="closeLeadChatDrawer()" aria-label="Close chat">
                &times;
              </button>
            </div>
            <div class="lead-chat-drawer-body">
              <app-lead-chat-tab
                [leadId]="chatLead.id"
                [initialConversationId]="chatDrawerConversationId()"
              />
            </div>
          </div>
        </div>
      }

      <!-- Live New Message Popups -->
      @if (messagePopups().length > 0) {
        <div class="lead-msg-popup-stack" aria-live="polite">
          @for (popup of messagePopups(); track popup.id) {
            <div class="lead-msg-popup" (click)="openChatFromPopup(popup)">
              <div class="lead-msg-popup-head">
                <span class="lead-msg-popup-channel" [class]="'ch-' + popup.channel">{{ popup.channel }}</span>
                <strong class="lead-msg-popup-name">{{ popup.senderName }}</strong>
                <button
                  type="button"
                  class="lead-msg-popup-close"
                  aria-label="Dismiss notification"
                  (click)="dismissPopup(popup.id, $event)"
                >
                  &times;
                </button>
              </div>
              <div class="lead-msg-popup-body">{{ popup.preview }}</div>
              <div class="lead-msg-popup-cta">Click to open chat</div>
            </div>
          }
        </div>
      }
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
        background: color-mix(in srgb, var(--color-surface) 88%, transparent);
        backdrop-filter: blur(24px) saturate(180%);
        -webkit-backdrop-filter: blur(24px) saturate(180%);
        border: 1px solid color-mix(in srgb, var(--color-border) 85%, rgba(255, 255, 255, 0.4));
        border-radius: 16px;
        box-shadow:
          0 20px 50px -12px rgba(15, 23, 42, 0.16),
          0 4px 16px -4px rgba(15, 23, 42, 0.08),
          inset 0 1px 0 rgba(255, 255, 255, 0.6);
        overflow: visible;
        animation: macWindowEnter 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
      }

      @keyframes macWindowEnter {
        from {
          opacity: 0;
          transform: scale(0.975) translateY(10px);
        }
        to {
          opacity: 1;
          transform: scale(1) translateY(0);
        }
      }

      .leads-header-bar {
        position: relative;
        z-index: 20;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        flex-wrap: wrap;
        padding: 11px 18px;
        border-bottom: 1px solid var(--color-border);
        border-top-left-radius: 16px;
        border-top-right-radius: 16px;
        background: color-mix(in srgb, var(--color-surface) 92%, transparent);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
      }

      .mac-traffic-lights {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        margin-right: 8px;
        padding: 4px 6px;
        border-radius: 999px;
      }

      .mac-dot {
        width: 12px;
        height: 12px;
        border-radius: 50%;
        display: inline-block;
        transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.2s ease;
        box-shadow: inset 0 0 0 0.5px rgba(0, 0, 0, 0.16);
      }

      .mac-traffic-lights:hover .mac-dot {
        transform: scale(1.12);
      }

      .mac-dot--close {
        background: #ff5f57;
      }

      .mac-dot--minimize {
        background: #febc2e;
      }

      .mac-dot--zoom {
        background: #28c840;
      }

      .leads-title-group {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }

      .leads-title-group h1 {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        letter-spacing: -0.02em;
        color: var(--color-text);
      }

      .view-switcher {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 3px;
        margin-left: 8px;
        border-radius: 9px;
        background: color-mix(in srgb, var(--color-surface-subtle) 90%, rgba(0, 0, 0, 0.04));
        border: 1px solid var(--color-border);
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.04);
      }

      .view-switch-btn {
        height: 26px;
        padding: 0 11px;
        border: none;
        border-radius: 7px;
        background: transparent;
        color: var(--color-text-muted);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        transition:
          background 0.22s cubic-bezier(0.22, 1, 0.36, 1),
          color 0.2s ease,
          transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1),
          box-shadow 0.22s ease;
      }

      .view-switch-btn:active {
        transform: scale(0.96);
      }

      .view-switch-btn svg {
        width: 13px;
        height: 13px;
      }

      .view-switch-btn:hover:not(.active) {
        color: var(--color-text);
      }

      .view-switch-btn.active {
        background: var(--color-surface);
        color: var(--color-text);
        box-shadow:
          0 1px 3px rgba(0, 0, 0, 0.1),
          0 1px 1px rgba(0, 0, 0, 0.06);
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

      .leads-filter-group app-dropdown {
        width: 155px;
        flex-shrink: 0;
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
        position: relative;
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
          background-color 0.8s ease,
          color 0.8s ease,
          border-color 0.8s ease,
          transform 0.4s ease;
      }

      .lead-status-label {
        position: relative;
        z-index: 2;
      }

      .lead-status-pill.status-updated {
        position: relative;
        z-index: 30;
        background-color: transparent !important;
        border-color: transparent !important;
      }

      .lead-status-pill.status-updated .lead-status-label {
        animation: statusTextSwap 3.8s ease-in-out;
      }

      @keyframes statusTextSwap {
        0% {
          opacity: 1;
          filter: blur(0);
        }
        34% {
          opacity: 0;
          filter: blur(3px);
        }
        56% {
          opacity: 0;
          filter: blur(3px);
        }
        90%,
        100% {
          opacity: 1;
          filter: blur(0);
        }
      }

      .lead-status-pill.status-updated::before {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: inherit;
        background: linear-gradient(
          90deg,
          color-mix(in srgb, currentColor 25%, transparent),
          currentColor,
          color-mix(in srgb, currentColor 25%, transparent)
        );
        opacity: 0.24;
        z-index: 1;
        animation: statusColorSlide 3.8s ease-in-out;
      }

      @keyframes statusColorSlide {
        0% {
          transform: translateX(0);
          opacity: 0.22;
        }
        38% {
          transform: translateX(55vw);
          opacity: 0;
        }
        52% {
          transform: translateX(-75vw);
          opacity: 0;
        }
        90% {
          transform: translateX(6px);
          opacity: 0.22;
        }
        100% {
          transform: translateX(0);
          opacity: 0.16;
        }
      }

      tr.row-updated td {
        animation: rowHighlightFade 2.2s ease-out;
      }

      @keyframes rowHighlightFade {
        0% {
          background-color: rgba(143, 184, 255, 0.18);
        }
        100% {
          background-color: transparent;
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

      .action-menu-wrap {
        position: relative;
        display: inline-flex;
        perspective: 900px;
      }

      .action-menu-wrap.is-open {
        z-index: 60;
      }

      .action-menu-trigger.open {
        background: var(--color-primary-soft);
        border-color: var(--color-primary-border);
        color: var(--color-primary);
        transform: rotate(90deg);
      }

      .action-menu-popover {
        position: absolute;
        top: calc(100% + 6px);
        right: 0;
        min-width: 148px;
        background: var(--color-surface);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        border: 1px solid var(--color-border);
        border-radius: 14px;
        padding: 5px;
        box-shadow: var(--shadow-popover);
        z-index: 80;
        display: flex;
        flex-direction: column;
        gap: 2px;
        transform-origin: top right;
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
        clip-path: inset(0 0 100% 0 round 14px);
        transform: rotateX(-14deg) translateY(-8px) scaleY(0.92);
        transition:
          opacity 0.22s cubic-bezier(0.4, 0, 0.2, 1),
          transform 0.24s cubic-bezier(0.4, 0, 0.2, 1),
          clip-path 0.24s cubic-bezier(0.4, 0, 0.2, 1),
          visibility 0s linear 0.24s;
      }

      .action-menu-popover.open {
        opacity: 1;
        visibility: visible;
        pointer-events: auto;
        clip-path: inset(0 0 0% 0 round 14px);
        transform: rotateX(0deg) translateY(0) scaleY(1);
        transition:
          opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1),
          transform 0.38s cubic-bezier(0.22, 1, 0.36, 1),
          clip-path 0.34s cubic-bezier(0.22, 1, 0.36, 1),
          visibility 0s linear 0s;
      }

      .action-menu-popover.open-up {
        top: auto;
        bottom: calc(100% + 6px);
        transform-origin: bottom right;
        clip-path: inset(100% 0 0 0 round 14px);
        transform: rotateX(14deg) translateY(8px) scaleY(0.92);
      }

      .action-menu-popover.open-up.open {
        clip-path: inset(0% 0 0 0 round 14px);
        transform: rotateX(0deg) translateY(0) scaleY(1);
      }

      .action-menu-item {
        border: none;
        background: transparent;
        width: 100%;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 10px;
        border-radius: 9px;
        font-size: 12.5px;
        font-weight: 500;
        color: var(--color-text-secondary);
        text-align: left;
        cursor: pointer;
        opacity: 0;
        transform: translateY(-6px) scale(0.96);
        transition:
          opacity 0.18s ease,
          transform 0.18s ease,
          background-color 0.16s ease,
          color 0.16s ease;
      }

      .action-menu-popover.open .action-menu-item {
        opacity: 1;
        transform: translateY(0) scale(1);
        transition:
          opacity 0.26s cubic-bezier(0.22, 1, 0.36, 1) calc(40ms + var(--item-index, 0) * 35ms),
          transform 0.34s cubic-bezier(0.34, 1.45, 0.64, 1) calc(40ms + var(--item-index, 0) * 35ms),
          background-color 0.16s ease,
          color 0.16s ease;
      }

      .action-menu-item svg {
        width: 14px;
        height: 14px;
        flex-shrink: 0;
        opacity: 0.8;
      }

      .action-menu-item:hover {
        background: var(--color-surface-muted);
        color: var(--color-text);
      }

      .action-menu-item.is-danger {
        color: var(--color-error-text);
      }

      .action-menu-item.is-danger:hover {
        background: var(--color-error-soft);
        color: var(--color-error);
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

      .lead-row-actions {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .lead-chat-trigger {
        position: relative;
      }

      .lead-chat-trigger.has-unread {
        width: auto;
        min-width: 26px;
        padding: 0 8px;
        gap: 5px;
        border-color: #ef4444;
        color: #ef4444;
        background: rgba(239, 68, 68, 0.12);
      }

      .lead-chat-trigger.has-unread:hover {
        background: #ffffff !important;
        border-color: #ffffff !important;
        color: #dc2626 !important;
      }

      .lead-chat-count {
        background: transparent !important;
        color: inherit !important;
        font-size: 11px;
        font-weight: 700;
        line-height: 1;
        pointer-events: none;
      }

      .lead-chat-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        z-index: 1050;
      }

      .lead-chat-drawer {
        width: 94vw;
        max-width: 1320px;
        height: 90vh;
        max-height: 92vh;
        overflow: hidden;
        background: var(--color-surface);
        color: var(--color-text);
        border: 1px solid var(--color-border);
        border-radius: 18px;
        box-shadow: var(--shadow-modal);
        display: flex;
        flex-direction: column;
        padding: 20px 24px;
        gap: 14px;
      }

      .lead-chat-drawer-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding-bottom: 12px;
        border-bottom: 1px solid var(--color-border);
        flex-shrink: 0;
      }

      .lead-chat-identity {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .lead-chat-avatar {
        width: 38px;
        height: 38px;
        border-radius: 11px;
        background: var(--color-primary-soft);
        border: 1px solid var(--color-primary-border);
        color: var(--color-primary);
        font-size: 13px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .lead-chat-drawer-head h3 {
        margin: 0;
        font-size: 16.5px;
        font-weight: 700;
        line-height: 1.25;
      }

      .lead-chat-drawer-body {
        flex: 1;
        min-height: 0;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }

      .lead-chat-drawer-body ::ng-deep app-lead-chat-tab,
      .lead-chat-drawer-body ::ng-deep .lct-shell {
        flex: 1;
        min-height: 0;
        height: 100%;
      }

      .lead-chat-close {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: 1px solid var(--color-border);
        background: var(--color-surface-subtle);
        color: var(--color-text-muted);
        font-size: 18px;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background-color 0.15s ease, color 0.15s ease;
      }

      .lead-chat-close:hover {
        background: var(--color-surface-muted);
        color: var(--color-text);
      }

      .lead-msg-popup-stack {
        position: fixed;
        right: 20px;
        bottom: 20px;
        z-index: 1100;
        display: flex;
        flex-direction: column;
        gap: 10px;
        width: min(340px, calc(100vw - 32px));
      }

      .lead-msg-popup {
        background: var(--color-surface);
        color: var(--color-text);
        border: 1px solid var(--color-primary-border);
        border-left: 4px solid var(--color-primary);
        border-radius: 12px;
        padding: 11px 13px;
        box-shadow: var(--shadow-popover);
        cursor: pointer;
        transition: transform 0.16s ease, box-shadow 0.16s ease;
      }

      .lead-msg-popup:hover {
        transform: translateY(-2px);
      }

      .lead-msg-popup-head {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 5px;
      }

      .lead-msg-popup-channel {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        padding: 2px 6px;
        border-radius: 999px;
        background: var(--color-primary-soft);
        color: var(--color-primary);
      }

      .lead-msg-popup-name {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 13px;
      }

      .lead-msg-popup-close {
        border: none;
        background: transparent;
        color: var(--color-text-muted);
        font-size: 16px;
        cursor: pointer;
        padding: 0 4px;
      }

      .lead-msg-popup-body {
        font-size: 12.5px;
        color: var(--color-text-secondary);
        overflow: hidden;
        text-overflow: ellipsis;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        margin-bottom: 4px;
      }

      .lead-msg-popup-cta {
        font-size: 11px;
        font-weight: 600;
        color: var(--color-primary);
      }

      /* ==========================================================================
         2026 Soft Futuristic Leads Design System (Light + Dark)
         ========================================================================== */
      :host {
        --leads-bg-mist-start: #F6F9FF;
        --leads-bg-mist-end: #EEF3FF;
        --leads-surface: rgba(255, 255, 255, 0.78);
        --leads-surface-row: rgba(255, 255, 255, 0.9);
        --leads-surface-row-hover: rgba(255, 255, 255, 0.98);
        --leads-accent-start: #8FB8FF;
        --leads-accent-end: #A9C7FF;
        --leads-accent-solid: #7BA9FF;
        --leads-text: #2B3350;
        --leads-text-muted: #8A94B3;
        --leads-border-soft: rgba(143, 184, 255, 0.22);
        --leads-shadow-card: 0 20px 50px -12px rgba(100, 140, 220, 0.14), 0 4px 16px -4px rgba(100, 140, 220, 0.08);
        --leads-shadow-row: 0 4px 16px -4px rgba(100, 140, 220, 0.08), 0 1px 3px rgba(100, 140, 220, 0.04);
        --leads-shadow-row-hover: 0 10px 28px -6px rgba(123, 169, 255, 0.24), inset 0 0 0 1px rgba(143, 184, 255, 0.35);
        --leads-radius-card: 28px;
        --leads-radius-row: 20px;
        --leads-radius-input: 16px;
        --leads-radius-pill: 999px;
        font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      }

      :host-context(.dark),
      :host-context([data-theme="dark"]),
      :host-context(body.dark-mode) {
        --leads-bg-mist-start: #0E1424;
        --leads-bg-mist-end: #131B30;
        --leads-surface: rgba(20, 28, 48, 0.78);
        --leads-surface-row: rgba(25, 35, 58, 0.85);
        --leads-surface-row-hover: rgba(32, 44, 72, 0.96);
        --leads-text: #E8EEFF;
        --leads-text-muted: #8E9CC0;
        --leads-border-soft: rgba(143, 184, 255, 0.16);
        --leads-shadow-card: 0 24px 60px -12px rgba(4, 8, 20, 0.65), 0 0 40px -10px rgba(143, 184, 255, 0.08);
        --leads-shadow-row: 0 4px 16px -4px rgba(4, 8, 20, 0.4);
        --leads-shadow-row-hover: 0 10px 28px -6px rgba(143, 184, 255, 0.18), inset 0 0 0 1px rgba(143, 184, 255, 0.28);
      }

      .leads-shell {
        background: linear-gradient(160deg, var(--leads-bg-mist-start) 0%, var(--leads-bg-mist-end) 100%);
        color: var(--leads-text);
      }

      .leads-main {
        padding: 10px 16px 14px !important;
      }

      .leads-card.mac-window {
        background: var(--leads-surface);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1px solid var(--leads-border-soft);
        border-radius: var(--leads-radius-card);
        box-shadow: var(--leads-shadow-card);
      }

      .leads-header-bar.mac-toolbar {
        border-bottom: 1px solid var(--leads-border-soft);
        padding: 10px 18px !important;
      }

      .leads-title-group {
        display: flex;
        align-items: center;
        gap: 14px;
      }

      .leads-title-icon {
        width: 38px;
        height: 38px;
        border-radius: 12px;
        background: linear-gradient(135deg, var(--leads-accent-start), var(--leads-accent-end));
        color: #ffffff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 6px 18px -2px rgba(143, 184, 255, 0.55);
        flex-shrink: 0;
      }

      .leads-title-icon svg {
        width: 20px;
        height: 20px;
      }

      .leads-title-group h1 {
        color: var(--leads-text);
        font-weight: 700;
        letter-spacing: -0.02em;
      }

      /* Segmented Switch */
      .view-switcher {
        position: relative;
        display: inline-flex;
        align-items: center;
        padding: 4px;
        border-radius: 8px;
        background: rgba(143, 184, 255, 0.14);
        border: 1px solid var(--leads-border-soft);
      }

      .view-switch-indicator {
        position: absolute;
        top: 4px;
        left: 4px;
        width: calc(50% - 4px);
        height: calc(100% - 8px);
        border-radius: 6px;
        background: linear-gradient(135deg, var(--leads-accent-start), var(--leads-accent-end));
        box-shadow: 0 4px 12px rgba(143, 184, 255, 0.45);
        transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        z-index: 0;
      }

      .view-switch-indicator.is-calendar {
        transform: translateX(100%);
      }

      .view-switch-btn {
        position: relative;
        z-index: 1;
        border-radius: 6px;
        transition: color 0.2s ease;
        min-width: 96px;
        justify-content: center;
      }

      .view-switch-btn.active {
        background: transparent !important;
        color: #ffffff !important;
        box-shadow: none !important;
      }

      /* Pill + Add Lead Button */
      .add-lead-pill-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 9px 18px;
        border: none;
        border-radius: var(--leads-radius-pill);
        background: linear-gradient(135deg, var(--leads-accent-start), var(--leads-accent-end));
        color: #ffffff;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 6px 20px -4px rgba(143, 184, 255, 0.6);
        transition: transform 0.2s ease, box-shadow 0.2s ease;
        white-space: nowrap;
      }

      .add-lead-pill-btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 10px 24px -4px rgba(143, 184, 255, 0.75);
      }

      .add-lead-pill-btn svg {
        width: 16px;
        height: 16px;
      }

      .leads-search-box {
        border: none !important;
        background: transparent !important;
        padding: 0 !important;
        box-shadow: none !important;
      }

      .leads-search-box ::ng-deep .debounced-search-input,
      .leads-filter-group ::ng-deep .dd-trigger {
        border-radius: 8px;
      }

      /* Floating Card Table Rows */
      .table-wrap {
        position: relative;
        overflow-x: hidden;
        overflow-y: auto;
        padding: 0 8px 4px !important;
      }

      .leads-light-beam {
        position: absolute;
        left: 0;
        right: 0;
        top: -120px;
        height: 120px;
        background: linear-gradient(
          180deg,
          rgba(143, 184, 255, 0) 0%,
          rgba(143, 184, 255, 0.14) 50%,
          rgba(169, 199, 255, 0) 100%
        );
        pointer-events: none;
        z-index: 2;
      }

      .users-table {
        border-collapse: separate !important;
        border-spacing: 0 4px !important;
        width: 100%;
      }

      .users-table thead th {
        border-bottom: none !important;
        color: var(--leads-text-muted);
        font-size: 11px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        padding: 6px 14px 2px;
      }

      .users-table tbody tr.lead-clickable-row {
        background: var(--leads-surface-row);
        box-shadow: var(--leads-shadow-row);
        border-radius: var(--leads-radius-row);
        transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
          box-shadow 0.22s ease,
          background-color 0.22s ease;
        animation: rowSlideUp 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
        animation-delay: calc(var(--row-index, 0) * 30ms);
      }

      .users-table tbody tr.lead-clickable-row:hover {
        transform: translateY(-2px);
        background: var(--leads-surface-row-hover);
        box-shadow: var(--leads-shadow-row-hover);
      }

      .users-table tbody tr.lead-clickable-row td {
        border: none !important;
        padding: 6px 12px !important;
        height: auto !important;
        background: transparent;
      }

      .users-table tbody tr.lead-clickable-row td:first-child {
        border-top-left-radius: var(--leads-radius-row);
        border-bottom-left-radius: var(--leads-radius-row);
      }

      .users-table tbody tr.lead-clickable-row td:last-child {
        border-top-right-radius: var(--leads-radius-row);
        border-bottom-right-radius: var(--leads-radius-row);
      }

      .avatar.avatar-operator {
        border-radius: 14px !important;
        color: #2B3350;
        font-weight: 700;
        box-shadow: 0 4px 12px rgba(143, 184, 255, 0.25);
      }

      .user-cell {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .user-meta {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        min-width: 0;
      }

      .user-name.lead-name-link {
        color: var(--leads-text);
        font-size: 13.5px;
        font-weight: 600;
        letter-spacing: -0.01em;
        line-height: 1.25;
        text-decoration: none;
      }

      .user-name.lead-name-link:hover {
        color: var(--leads-accent-solid);
      }

      .user-sub {
        color: var(--leads-text-muted);
        font-size: 11.5px;
        font-weight: 500;
        letter-spacing: 0.01em;
        line-height: 1.2;
        opacity: 0.88;
      }

      .last-active,
      .dept-text {
        color: var(--leads-text-muted);
      }

      .tabular-nums {
        font-variant-numeric: tabular-nums;
      }

      /* Soft Tinted Pills */
      .role-badge,
      .lead-status-pill,
      .follow-up-pill {
        border-radius: var(--leads-radius-pill) !important;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-variant-numeric: tabular-nums;
      }

      .role-badge.priority-empty {
        background: rgba(138, 148, 179, 0.14);
        color: var(--leads-text-muted);
      }

      .priority-dot,
      .status-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
        flex-shrink: 0;
      }

      .status-dot {
        animation: statusDotPulse 2.8s ease-in-out infinite;
      }

      /* Circular Soft Action Buttons */
      .action-icon-btn {
        border-radius: var(--leads-radius-pill) !important;
        background: rgba(143, 184, 255, 0.12);
        border: 1px solid var(--leads-border-soft);
        color: var(--leads-text);
        transition: transform 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
      }

      .action-icon-btn:hover {
        transform: translateY(-1px);
        background: rgba(143, 184, 255, 0.22);
        box-shadow: 0 4px 14px rgba(143, 184, 255, 0.35);
      }

      @keyframes rowSlideUp {
        from {
          opacity: 0;
          transform: translateY(10px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @keyframes statusDotPulse {
        0%, 100% {
          opacity: 1;
          transform: scale(1);
        }
        50% {
          opacity: 0.45;
          transform: scale(0.8);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .leads-light-beam {
          display: none;
        }
        .users-table tbody tr.lead-clickable-row,
        .status-dot,
        .view-switch-indicator,
        .bulk-selection-bar {
          animation: none !important;
          transition: none !important;
        }
      }

      /* Drag-to-Select Checkboxes & Floating Bulk Action Bar */
      .select-col {
        width: 44px;
        padding-left: 16px !important;
        padding-right: 4px !important;
        text-align: center;
      }

      .lead-checkbox {
        width: 20px;
        height: 20px;
        border-radius: 7px;
        border: 1.5px solid rgba(138, 148, 179, 0.45);
        background: transparent;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 0;
        color: #ffffff;
        transition: all 0.18s cubic-bezier(0.22, 1, 0.36, 1);
        user-select: none;
        touch-action: none;
      }

      .lead-checkbox:hover {
        border-color: var(--leads-accent-solid);
        box-shadow: 0 0 0 4px rgba(143, 184, 255, 0.18);
      }

      .lead-checkbox.checked,
      .lead-checkbox.indeterminate {
        border-color: transparent;
        background: linear-gradient(135deg, var(--leads-accent-start), var(--leads-accent-end));
        box-shadow: 0 4px 12px rgba(143, 184, 255, 0.45);
      }

      .lead-checkbox svg {
        width: 13px;
        height: 13px;
      }

      .indeterminate-bar {
        width: 10px;
        height: 2px;
        border-radius: 2px;
        background: #ffffff;
      }

      .users-table tbody tr.lead-clickable-row.row-selected {
        background: rgba(143, 184, 255, 0.14) !important;
        box-shadow: 0 8px 24px -6px rgba(123, 169, 255, 0.25), inset 0 0 0 1.5px rgba(143, 184, 255, 0.55) !important;
      }

      .users-table tbody tr.lead-clickable-row.row-selected td {
        background: transparent !important;
      }

      .bulk-selection-bar {
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 60;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 8px 12px 8px 16px;
        border-radius: 999px;
        background: rgba(24, 32, 54, 0.92);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid rgba(143, 184, 255, 0.28);
        box-shadow: 0 16px 40px -8px rgba(10, 18, 40, 0.45), 0 0 24px rgba(143, 184, 255, 0.2);
        color: #ffffff;
        animation: bulkBarSlideUp 0.25s cubic-bezier(0.22, 1, 0.36, 1) both;
      }

      .bulk-count-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }

      .bulk-count-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--leads-accent-start);
        box-shadow: 0 0 8px var(--leads-accent-start);
      }

      .bulk-bar-divider {
        width: 1px;
        height: 18px;
        background: rgba(255, 255, 255, 0.16);
      }

      .bulk-bar-btn {
        border: none;
        background: rgba(255, 255, 255, 0.1);
        color: #e8eeff;
        padding: 6px 14px;
        border-radius: 999px;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.18s ease, transform 0.18s ease;
      }

      .bulk-bar-btn:hover:not(:disabled) {
        background: rgba(255, 255, 255, 0.18);
        transform: translateY(-1px);
      }

      .bulk-bar-btn.is-danger {
        background: rgba(239, 68, 68, 0.22);
        color: #fca5a5;
      }

      .bulk-bar-btn.is-danger:hover:not(:disabled) {
        background: rgba(239, 68, 68, 0.36);
        color: #ffffff;
      }

      .bulk-bar-btn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }

      @keyframes bulkBarSlideUp {
        from {
          opacity: 0;
          transform: translate(-50%, 16px);
        }
        to {
          opacity: 1;
          transform: translate(-50%, 0);
        }
      }
    `,
  ],
})
export class LeadListComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('leadsTbody') leadsTbody?: ElementRef<HTMLTableSectionElement>;
  @ViewChild('lightBeam') lightBeam?: ElementRef<HTMLDivElement>;
  private beamTween?: gsap.core.Tween;

  // Drag-to-select (paint selection) state
  readonly selectedLeadIds = signal<Set<number | string>>(new Set());
  readonly bulkDeleting = signal(false);
  private isDraggingSelection = false;
  private dragSelectMode: 'select' | 'deselect' = 'select';

  readonly selectedCount = computed(() => this.selectedLeadIds().size);
  readonly allVisibleSelected = computed(() => {
    const visible = this.filteredLeads();
    if (visible.length === 0) return false;
    const selected = this.selectedLeadIds();
    return visible.every((l) => selected.has(l.id));
  });
  readonly someVisibleSelected = computed(() => {
    const visible = this.filteredLeads();
    if (visible.length === 0) return false;
    const selected = this.selectedLeadIds();
    const count = visible.filter((l) => selected.has(l.id)).length;
    return count > 0 && count < visible.length;
  });
  private readonly leadService = inject(LeadService);
  private readonly leadChatbotService = inject(LeadChatbotService);
  private readonly socketService = inject(ChatbotSocketService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly socketSubs = new Subscription();
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  readonly loading = this.leadService.loading;
  readonly pagination = this.leadService.pagination;
  readonly statusOptions = signal<string[]>([]);
  readonly priorityOptions = signal<string[]>([]);
  private readonly api = inject(ApiService);
  readonly pageSizeOptions = [5, 10, 15, 20, 50];

  readonly currentPage = signal(1);
  readonly pageSize = signal(15);
  readonly searchQuery = signal('');
  readonly selectedStatus = signal('');
  readonly selectedPriority = signal('');
  readonly selectedStatusItems = signal<SingleDropdownOption[]>([]);
  readonly selectedPriorityItems = signal<SingleDropdownOption[]>([]);
  readonly viewMode = signal<'table' | 'calendar'>('table');
  readonly calendarYear = signal(new Date().getFullYear());
  readonly calendarMonth = signal(new Date().getMonth() + 1);
  readonly followUpModalOpen = signal(false);
  readonly selectedFollowUpLead = signal<Lead | null>(null);
  readonly recentlyUpdatedLeadId = signal<number | null>(null);
  readonly previousLeadStatus = signal<{ id: number; statusName: string; color?: string } | null>(null);
  readonly openActionLeadId = signal<number | null>(null);
  readonly leadPendingDelete = signal<Lead | null>(null);
  readonly deletingLead = signal(false);
  readonly unreadMap = signal<Record<number, LeadUnreadSummary | undefined>>({});
  readonly chatDrawerLead = signal<Lead | null>(null);
  readonly chatDrawerConversationId = signal<number | null>(null);
  readonly messagePopups = signal<
    Array<{
      id: string;
      leadId: number | null;
      conversationId: number;
      senderName: string;
      channel: ChatChannel;
      preview: string;
    }>
  >([]);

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
    this.loadDropdownFilters();
    this.leadService.loadOptions().subscribe({ error: () => { } });
    this.initLiveChatNotifications();
  }

  private initLiveChatNotifications(): void {
    if (!this.authService.isAuthenticated()) return;

    this.socketService.connect();

    this.socketSubs.add(
      this.socketService.leadCreated$.subscribe(() => {
        this.fetchLeads();
      })
    );

    this.socketSubs.add(
      this.socketService.conversationUpdated$.subscribe((evt) => {
        if (evt.leadId && evt.unreadCount === 0) {
          this.unreadMap.update((prev) => {
            const current = prev[evt.leadId!];
            if (!current) return prev;
            return {
              ...prev,
              [evt.leadId!]: { ...current, totalUnread: 0 },
            };
          });
        } else {
          this.fetchLeads();
        }
      })
    );

    this.socketSubs.add(
      this.socketService.messageNew$.subscribe((evt: SocketMessageEvent) => {
        this.fetchLeads();

        if (evt.direction === 'inbound' && evt.senderType === 'customer') {
          this.pushMessagePopup(evt);
        }
      })
    );
  }

  private syncUnreadFromLeads(leads: Lead[]): void {
    const next: Record<number, LeadUnreadSummary | undefined> = {};
    for (const lead of leads) {
      if ((lead.unreadCount || 0) > 0 || lead.latestConversationId) {
        next[lead.id] = {
          leadId: lead.id,
          totalUnread: Number(lead.unreadCount || 0),
          latestConversationId: lead.latestConversationId ?? null,
          latestChannel: (lead.latestChannel as ChatChannel) || null,
          lastMessageAt: null,
          lastMessagePreview: '',
        };
      }
    }
    this.unreadMap.set(next);
  }

  private pushMessagePopup(evt: SocketMessageEvent): void {
    const popupId = `${evt.conversationId}-${evt.messageId || Date.now()}`;
    const leadId = evt.leadId || evt.contactId || null;
    const senderName = evt.contactName || `Lead #${leadId || evt.conversationId}`;
    const preview = (evt.content || `[${evt.messageType}]`).trim();

    this.messagePopups.update((list) => [
      {
        id: popupId,
        leadId: leadId ? Number(leadId) : null,
        conversationId: evt.conversationId,
        senderName,
        channel: evt.channel,
        preview,
      },
      ...list.slice(0, 3),
    ]);

    setTimeout(() => {
      this.dismissPopup(popupId);
    }, 10000);
  }

  dismissPopup(popupId: string, event?: MouseEvent): void {
    if (event) event.stopPropagation();
    this.messagePopups.update((list) => list.filter((p) => p.id !== popupId));
  }

  openChatFromPopup(popup: {
    id: string;
    leadId: number | null;
    conversationId: number;
    senderName: string;
  }): void {
    this.dismissPopup(popup.id);
    if (!popup.leadId) {
      void this.router.navigate(['/chatbot/inbox'], {
        queryParams: { conversationId: popup.conversationId },
      });
      return;
    }

    const existing = this.filteredLeads().find((l) => l.id === popup.leadId);
    if (existing) {
      this.openLeadChatDrawer(existing, popup.conversationId);
      return;
    }

    this.leadService.fetchLeadById(popup.leadId).subscribe({
      next: (lead) => {
        if (lead) {
          this.openLeadChatDrawer(lead, popup.conversationId);
        } else {
          void this.router.navigate(['/leads', popup.leadId], {
            queryParams: { tab: 'chat', conversationId: popup.conversationId },
          });
        }
      },
      error: () => {
        void this.router.navigate(['/chatbot/inbox'], {
          queryParams: { conversationId: popup.conversationId },
        });
      },
    });
  }

  openLeadChatDrawer(lead: Lead, conversationId?: number | null): void {
    const convId = conversationId ?? this.unreadMap()[lead.id]?.latestConversationId ?? null;
    this.chatDrawerConversationId.set(convId);
    this.chatDrawerLead.set(lead);
  }

  closeLeadChatDrawer(): void {
    this.chatDrawerLead.set(null);
    this.chatDrawerConversationId.set(null);
    this.fetchLeads();
  }

  private loadDropdownFilters(): void {
    this.api
      .get<{ success: boolean; data: { id: number; label: string }[] }>('/web/dropdown', {
        type: 'lead_status',
        limit: '100',
      })
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res.data)) {
            this.statusOptions.set(res.data.map((item) => item.label));
          }
        },
      });

    this.api
      .get<{ success: boolean; data: { id: number; label: string }[] }>('/web/dropdown', {
        type: 'priority',
        limit: '100',
      })
      .subscribe({
        next: (res) => {
          if (res?.success && Array.isArray(res.data)) {
            this.priorityOptions.set(res.data.map((item) => item.label));
          }
        },
      });
  }

  ngOnDestroy(): void {
    this.socketSubs.unsubscribe();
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
      .subscribe({
        next: (leads) => this.syncUnreadFromLeads(leads),
        error: () => { },
      });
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
      .subscribe({ error: () => { } });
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

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    this.selectedStatusItems.set(items);
    this.onStatusChange(items[0]?.label ?? '');
  }

  onPriorityDropdownChange(items: SingleDropdownOption[]): void {
    this.selectedPriorityItems.set(items);
    this.onPriorityChange(items[0]?.label ?? '');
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

  @HostListener('document:click')
  onDocumentClick(): void {
    if (this.openActionLeadId() !== null) {
      this.openActionLeadId.set(null);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.openActionLeadId.set(null);
  }

  toggleActionMenu(leadId: number, event: MouseEvent): void {
    event.stopPropagation();
    this.openActionLeadId.update((current) => (current === leadId ? null : leadId));
  }

  viewLeadProfile(lead: Lead): void {
    this.openActionLeadId.set(null);
    void this.router.navigate(['/leads', lead.id]);
  }

  editLead(lead: Lead): void {
    this.openActionLeadId.set(null);
    void this.router.navigate(['/leads/edit', lead.id]);
  }

  requestDeleteLead(lead: Lead): void {
    this.openActionLeadId.set(null);
    this.leadPendingDelete.set(lead);
  }

  cancelDeleteLead(): void {
    if (this.deletingLead()) return;
    this.leadPendingDelete.set(null);
  }

  confirmDeleteLead(): void {
    const target = this.leadPendingDelete();
    if (!target || this.deletingLead()) return;
    this.deletingLead.set(true);
    this.leadService.deleteLead(target.id).subscribe({
      next: () => {
        this.deletingLead.set(false);
        this.leadPendingDelete.set(null);
        this.fetchLeads();
        if (this.viewMode() === 'calendar') {
          this.fetchCalendarLeads();
        }
      },
      error: () => {
        this.deletingLead.set(false);
      },
    });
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
      error: () => { },
    });
  }

  closeFollowUpModal(): void {
    this.followUpModalOpen.set(false);
    this.selectedFollowUpLead.set(null);
  }

  onFollowUpSaved(updatedLead?: Lead): void {
    const prev = this.selectedFollowUpLead();
    if (updatedLead?.id) {
      if (prev && prev.id === updatedLead.id) {
        this.previousLeadStatus.set({
          id: prev.id,
          statusName: prev.statusName,
          color: prev.color,
        });
        setTimeout(() => {
          if (this.previousLeadStatus()?.id === updatedLead.id) {
            this.previousLeadStatus.set(null);
          }
        }, 1750);
      }
      this.recentlyUpdatedLeadId.set(updatedLead.id);
      setTimeout(() => {
        if (this.recentlyUpdatedLeadId() === updatedLead.id) {
          this.recentlyUpdatedLeadId.set(null);
        }
      }, 4000);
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
    this.selectedStatusItems.set([]);
    this.selectedPriorityItems.set([]);
    this.currentPage.set(1);
    this.refreshActiveView();
  }

  ngAfterViewInit(): void {
    if (this.leadsTbody?.nativeElement) {
      autoAnimate(this.leadsTbody.nativeElement, { duration: 240, easing: 'ease-out' });
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReduced && this.lightBeam?.nativeElement) {
      this.beamTween = gsap.fromTo(
        this.lightBeam.nativeElement,
        { y: 0 },
        {
          y: 820,
          duration: 7,
          ease: 'power1.inOut',
          repeat: -1,
        }
      );
    }
  }

  @HostListener('window:pointerup')
  onWindowPointerUp(): void {
    this.isDraggingSelection = false;
  }

  isLeadSelected(id: number | string): boolean {
    return this.selectedLeadIds().has(id);
  }

  onRowSelectionPointerDown(lead: Lead, event: PointerEvent): void {
    event.stopPropagation();
    event.preventDefault();
    this.isDraggingSelection = true;
    this.dragSelectMode = this.isLeadSelected(lead.id) ? 'deselect' : 'select';
    this.applySelectionToLead(lead.id, this.dragSelectMode);
  }

  onRowPointerEnter(lead: Lead): void {
    if (!this.isDraggingSelection) return;
    this.applySelectionToLead(lead.id, this.dragSelectMode);
  }

  private applySelectionToLead(id: number | string, mode: 'select' | 'deselect'): void {
    const next = new Set(this.selectedLeadIds());
    if (mode === 'select') {
      next.add(id);
    } else {
      next.delete(id);
    }
    this.selectedLeadIds.set(next);
  }

  toggleSelectAll(): void {
    const visible = this.filteredLeads();
    const next = new Set(this.selectedLeadIds());
    if (this.allVisibleSelected()) {
      visible.forEach((l) => next.delete(l.id));
    } else {
      visible.forEach((l) => next.add(l.id));
    }
    this.selectedLeadIds.set(next);
  }

  clearSelection(): void {
    this.selectedLeadIds.set(new Set());
  }

  bulkDeleteSelected(): void {
    const ids = Array.from(this.selectedLeadIds());
    if (ids.length === 0 || this.bulkDeleting()) return;

    this.bulkDeleting.set(true);
    let completed = 0;
    ids.forEach((id) => {
      this.leadService.deleteLead(Number(id)).subscribe({
        next: () => {
          completed++;
          if (completed === ids.length) {
            this.bulkDeleting.set(false);
            this.clearSelection();
          }
        },
        error: () => {
          completed++;
          if (completed === ids.length) {
            this.bulkDeleting.set(false);
          }
        },
      });
    });
  }

  getAvatarGradient(name: string): string {
    const gradients = [
      'linear-gradient(135deg, #DDE9FF 0%, #B8D2FF 100%)',
      'linear-gradient(135deg, #E2E0FF 0%, #C7C3FF 100%)',
      'linear-gradient(135deg, #D8F3EC 0%, #B2E5D8 100%)',
      'linear-gradient(135deg, #FFE4EC 0%, #FFC7D9 100%)',
      'linear-gradient(135deg, #FFF0D6 0%, #FFE0AC 100%)',
      'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 100%)',
    ];
    let hash = 0;
    const str = (name || 'Lead').trim();
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return gradients[Math.abs(hash) % gradients.length];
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
