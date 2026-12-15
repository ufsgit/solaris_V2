import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import { AlertService } from '../../../services/alert.service';
import { Lead } from '../lead.model';
import { LeadService } from '../lead.service';
import { LeadDocumentsTabComponent } from './tabs/lead-documents-tab/lead-documents-tab.component';
import { LeadProfileTabComponent } from './tabs/lead-profile-tab/lead-profile-tab.component';
import { LeadTasksTabComponent } from './tabs/lead-tasks-tab/lead-tasks-tab.component';
import { LeadTimelineTabComponent } from './tabs/lead-timeline-tab/lead-timeline-tab.component';
import { LeadChatTabComponent } from './tabs/lead-chat-tab/lead-chat-tab.component';

export type LeadDetailTab = 'profile' | 'timeline' | 'documents' | 'tasks' | 'chat';

@Component({
  selector: 'app-lead-detail',
  standalone: true,
  imports: [
    CommonModule,
    AppNavbarComponent,
    ActionButtonComponent,
    LeadProfileTabComponent,
    LeadTimelineTabComponent,
    LeadDocumentsTabComponent,
    LeadTasksTabComponent,
    LeadChatTabComponent,
  ],
  template: `
    <app-navbar activeId="leads" />
    @if (lead(); as current) {
      <div class="detail-page">
        <header class="detail-header">
          <div class="header-inner">
            <div class="lead-identity">
              <div class="lead-avatar">{{ getInitial(current.leadName) }}</div>
              <div class="identity-text">
                <div class="name-row">
                  <h1>{{ current.leadName }}</h1>
                  <span class="role-pill">lead</span>
                </div>
                <div class="phone-row">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.86 19.86 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  <span>{{ current.countryCode ? current.countryCode + ' ' : '' }}{{ current.phoneNumber }}</span>
                </div>
              </div>
            </div>

            <div class="header-actions">
              <app-action-button label="Edit" variant="secondary" size="sm" [fullWidth]="false" (pressed)="onEdit(current.id)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </app-action-button>
              <app-action-button label="Delete" variant="danger" size="sm" [fullWidth]="false" (pressed)="openDeleteConfirm()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M3 6h18" />
                  <path d="M8 6V4h8v2" />
                  <path d="M19 6l-1 14H6L5 6" />
                </svg>
              </app-action-button>
              <app-action-button label="Cancel" variant="outline" size="sm" [fullWidth]="false" (pressed)="onCancel()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="m15 9-6 6" />
                  <path d="m9 9 6 6" />
                </svg>
              </app-action-button>
            </div>
          </div>

          <nav class="tabs-bar" aria-label="Lead sections">
            <button
              type="button"
              class="tab-item"
              [class.active]="activeTab() === 'profile'"
              (click)="activeTab.set('profile')"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span>Profile</span>
            </button>

            <button
              type="button"
              class="tab-item"
              [class.active]="activeTab() === 'timeline'"
              (click)="activeTab.set('timeline')"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              <span>Timeline</span>
            </button>

            <button
              type="button"
              class="tab-item"
              [class.active]="activeTab() === 'documents'"
              (click)="activeTab.set('documents')"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
              </svg>
              <span>Documents</span>
            </button>

            <button
              type="button"
              class="tab-item"
              [class.active]="activeTab() === 'tasks'"
              (click)="activeTab.set('tasks')"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <span>Tasks</span>
              @if (current.followUpDate || current.isFollow) {
                <span class="tab-count">1</span>
              }
            </button>

            <button
              type="button"
              class="tab-item"
              [class.active]="activeTab() === 'chat'"
              (click)="activeTab.set('chat')"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span>Chat</span>
            </button>
          </nav>
        </header>

        <main class="detail-body">
          @switch (activeTab()) {
            @case ('profile') {
              <app-lead-profile-tab [lead]="current"></app-lead-profile-tab>
            }
            @case ('timeline') {
              <app-lead-timeline-tab [lead]="current"></app-lead-timeline-tab>
            }
            @case ('documents') {
              <app-lead-documents-tab [lead]="current"></app-lead-documents-tab>
            }
            @case ('tasks') {
              <app-lead-tasks-tab [lead]="current"></app-lead-tasks-tab>
            }
            @case ('chat') {
              <app-lead-chat-tab
                [leadId]="current.id"
                [initialConversationId]="initialConversationId()"
              ></app-lead-chat-tab>
            }
          }
        </main>

        @if (confirmDeleteOpen()) {
          <div class="confirm-backdrop" (click)="closeDeleteConfirm()" role="presentation">
            <div
              class="confirm-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-title"
              (click)="$event.stopPropagation()"
            >
              <h3 id="delete-title">Delete Lead</h3>
              <p>Are you sure you want to delete <strong>{{ current.leadName }}</strong>?</p>
              <div class="confirm-actions">
                <app-action-button
                  label="Cancel"
                  variant="secondary"
                  [fullWidth]="false"
                  [disabled]="deleting()"
                  (pressed)="closeDeleteConfirm()"
                ></app-action-button>
                <app-action-button
                  label="Delete"
                  loadingText="Deleting..."
                  [loading]="deleting()"
                  variant="danger"
                  [fullWidth]="false"
                  [disabled]="deleting()"
                  (pressed)="confirmDelete(current)"
                ></app-action-button>
              </div>
            </div>
          </div>
        }
      </div>
    }
  `,
  styles: [
    `
      .detail-page {
        min-height: 100vh;
        background: #f8fafc;
        color: #0f172a;
      }
      .detail-header {
        background: #ffffff;
        border-bottom: 1px solid #e2e8f0;
      }
      .header-inner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.9rem 1.75rem;
        flex-wrap: wrap;
      }
      .lead-identity {
        display: flex;
        align-items: center;
        gap: 0.85rem;
      }
      .lead-avatar {
        width: 42px;
        height: 42px;
        border-radius: 10px;
        background: #4f46e5;
        color: #ffffff;
        font-size: 1.1rem;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .name-row {
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }
      .name-row h1 {
        margin: 0;
        font-size: 1.02rem;
        font-weight: 700;
      }
      .role-pill {
        background: #eef2ff;
        color: #4f46e5;
        font-size: 0.68rem;
        font-weight: 600;
        padding: 0.12rem 0.48rem;
        border-radius: 6px;
      }
      .phone-row {
        display: flex;
        align-items: center;
        gap: 0.35rem;
        margin-top: 0.2rem;
        font-size: 0.76rem;
        color: #64748b;
      }
      .phone-row svg,
      .header-actions svg {
        width: 14px;
        height: 14px;
      }
      .header-actions {
        display: flex;
        align-items: center;
        gap: 0.55rem;
      }
      .btn-edit,
      .btn-delete,
      .btn-cancel {
        height: 33px;
        padding: 0 0.85rem;
        border-radius: 7px;
        font-size: 0.8rem;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        cursor: pointer;
      }
      .btn-edit,
      .btn-cancel {
        background: #ffffff;
        color: #1e293b;
        border: 1px solid #cbd5e1;
      }
      .btn-edit:hover,
      .btn-cancel:hover {
        background: #f8fafc;
      }
      .btn-delete {
        background: #fef2f2;
        color: #dc2626;
        border: 1px solid #fecaca;
      }
      .btn-delete:hover {
        background: #fee2e2;
      }
      .tabs-bar {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        border-top: 1px solid #f1f5f9;
        padding: 0 1.75rem;
      }
      .tab-item {
        background: transparent;
        border: none;
        border-bottom: 2px solid transparent;
        padding: 0.72rem 0.75rem;
        font-size: 0.78rem;
        font-weight: 500;
        color: #64748b;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.45rem;
        cursor: pointer;
        white-space: nowrap;
      }
      .tab-item svg {
        width: 14px;
        height: 14px;
        flex-shrink: 0;
      }
      .tab-item:hover {
        color: #0f172a;
        background: #f8fafc;
      }
      .tab-item.active {
        color: #4f46e5;
        font-weight: 600;
        border-bottom-color: #4f46e5;
      }
      .tab-count {
        background: #eef2ff;
        color: #4f46e5;
        font-size: 0.66rem;
        font-weight: 700;
        padding: 0.08rem 0.42rem;
        border-radius: 9999px;
      }
      .detail-body {
        padding: 1.25rem 1.75rem;
      }
      .confirm-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1rem;
        z-index: 1000;
      }
      .confirm-dialog {
        width: 100%;
        max-width: 380px;
        background: #ffffff;
        border-radius: 10px;
        padding: 1.35rem 1.5rem;
        box-shadow: 0 20px 45px rgba(15, 23, 42, 0.25);
      }
      .confirm-dialog h3 {
        margin: 0 0 0.5rem;
        font-size: 1.02rem;
        font-weight: 700;
      }
      .confirm-dialog p {
        margin: 0 0 1.25rem;
        font-size: 0.86rem;
        color: #475569;
      }
      .confirm-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.6rem;
      }
      .btn-delete-solid {
        height: 33px;
        padding: 0 0.95rem;
        border-radius: 7px;
        border: none;
        background: #dc2626;
        color: #ffffff;
        font-size: 0.8rem;
        font-weight: 600;
        cursor: pointer;
      }
      .btn-delete-solid:hover:not(:disabled) {
        background: #b91c1c;
      }
      @media (max-width: 768px) {
        .tabs-bar {
          display: flex;
          overflow-x: auto;
          padding: 0 1rem;
        }
        .tab-item {
          flex: 1 0 auto;
        }
        .header-inner,
        .detail-body {
          padding-left: 1rem;
          padding-right: 1rem;
        }
      }
    `,
  ],
})
export class LeadDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly leadService = inject(LeadService);
  private readonly alertService = inject(AlertService);

  readonly activeTab = signal<LeadDetailTab>('profile');
  readonly initialConversationId = signal<number | null>(null);
  readonly lead = signal<Lead | undefined>(undefined);
  readonly confirmDeleteOpen = signal(false);
  readonly deleting = signal(false);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      void this.router.navigate(['/leads']);
      return;
    }

    const tabParam = this.route.snapshot.queryParamMap.get('tab');
    if (tabParam === 'chat' || tabParam === 'profile' || tabParam === 'timeline' || tabParam === 'documents' || tabParam === 'tasks') {
      this.activeTab.set(tabParam);
    }
    const convParam = Number(this.route.snapshot.queryParamMap.get('conversationId'));
    if (Number.isInteger(convParam) && convParam > 0) {
      this.initialConversationId.set(convParam);
    }

    this.leadService.fetchLeadById(id).subscribe({
      next: (found) => this.lead.set(found),
      error: () => {
        void this.router.navigate(['/leads']);
      },
    });
  }

  getInitial(name: string): string {
    return name.trim().charAt(0).toUpperCase() || 'L';
  }

  onEdit(id: number): void {
    void this.router.navigate(['/leads/edit', id]);
  }

  openDeleteConfirm(): void {
    this.confirmDeleteOpen.set(true);
  }

  closeDeleteConfirm(): void {
    if (!this.deleting()) {
      this.confirmDeleteOpen.set(false);
    }
  }

  confirmDelete(current: Lead): void {
    if (this.deleting()) return;
    this.deleting.set(true);

    this.leadService
      .deleteLead(current.id)
      .pipe(finalize(() => this.deleting.set(false)))
      .subscribe({
        next: () => {
          this.confirmDeleteOpen.set(false);
          void this.alertService
            .success(`Lead "${current.leadName}" has been deleted.`, 'Lead Deleted')
            .then(() => {
              void this.router.navigate(['/leads']);
            });
        },
        error: () => {
          this.confirmDeleteOpen.set(false);
        },
      });
  }

  onCancel(): void {
    void this.router.navigate(['/leads']);
  }
}
