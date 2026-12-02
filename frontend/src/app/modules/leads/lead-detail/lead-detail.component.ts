import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AlertService } from '../../../services/alert.service';
import { Lead } from '../lead.model';
import { LeadService } from '../lead.service';

@Component({
  selector: 'app-lead-detail',
  standalone: true,
  imports: [CommonModule],
  template: `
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
                  <span>{{ current.phoneNumber }}</span>
                </div>
              </div>
            </div>

            <div class="header-actions">
              <button type="button" class="btn-edit" (click)="onEdit(current.id)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
                <span>Edit</span>
              </button>
              <button type="button" class="btn-delete" (click)="openDeleteConfirm()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M3 6h18" />
                  <path d="M8 6V4h8v2" />
                  <path d="M19 6l-1 14H6L5 6" />
                </svg>
                <span>Delete</span>
              </button>
              <button type="button" class="btn-cancel" (click)="onCancel()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="m15 9-6 6" />
                  <path d="m9 9 6 6" />
                </svg>
                <span>Cancel</span>
              </button>
            </div>
          </div>

          <nav class="tabs-bar" aria-label="Lead sections">
            <button type="button" class="tab-item active">
              Profile
            </button>
          </nav>
        </header>

        <main class="detail-body">
          <section class="info-card">
            <div class="profile-head">
              <div class="profile-icon-box">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <circle cx="9" cy="10" r="2" />
                  <path d="M15 9h3" />
                  <path d="M15 13h3" />
                  <path d="M6 16c1-2 5-2 6 0" />
                </svg>
              </div>
              <div>
                <h2>Lead Basic Profile</h2>
                <p class="card-sub">Lead background, pipeline summary, and consultation notes</p>
              </div>
            </div>

            <div class="priority-tag">{{ current.priority }}</div>

            <div class="kv-grid">
              <div class="kv-item">
                <span class="kv-label">ASSIGNEE / AGENT :</span>
                <span class="kv-value">{{ current.assignedTo }}</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">DUE DATE :</span>
                <span class="kv-value">{{ current.dateAdded }}</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">LEAD STATUS :</span>
                <span class="kv-value">{{ current.statusName }}</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">LEAD ID :</span>
                <span class="kv-value">{{ current.leadCode }}</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">PHONE :</span>
                <span class="kv-value">{{ current.countryCode ? current.countryCode + ' ' : '' }}{{ current.phoneNumber }}</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">EMAIL :</span>
                <span class="kv-value">{{ current.email || 'No mail' }}</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">ENQUIRY FOR :</span>
                <span class="kv-value">{{ current.enquiryFor || '-' }}</span>
              </div>
              <div class="kv-item">
                <span class="kv-label">BRANCH / DEPT :</span>
                <span class="kv-value">{{ current.branchName || '-' }}{{ current.departmentName ? ' / ' + current.departmentName : '' }}</span>
              </div>
              <div class="kv-item full-row">
                <span class="kv-label">ADDRESS :</span>
                <span class="kv-value">{{ current.address || 'No address added' }}</span>
              </div>
            </div>
          </section>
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
                <button
                  type="button"
                  class="btn-cancel"
                  [disabled]="deleting()"
                  (click)="closeDeleteConfirm()"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  class="btn-delete-solid"
                  [disabled]="deleting()"
                  (click)="confirmDelete(current)"
                >
                  {{ deleting() ? 'Deleting...' : 'Delete' }}
                </button>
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
        padding: 1rem 1.75rem;
        flex-wrap: wrap;
      }
      .lead-identity {
        display: flex;
        align-items: center;
        gap: 0.9rem;
      }
      .lead-avatar {
        width: 44px;
        height: 44px;
        border-radius: 10px;
        background: #4f46e5;
        color: #ffffff;
        font-size: 1.15rem;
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
        font-size: 1.05rem;
        font-weight: 700;
      }
      .role-pill {
        background: #eef2ff;
        color: #4f46e5;
        font-size: 0.72rem;
        font-weight: 600;
        padding: 0.15rem 0.5rem;
        border-radius: 6px;
      }
      .phone-row {
        display: flex;
        align-items: center;
        gap: 0.35rem;
        margin-top: 0.2rem;
        font-size: 0.78rem;
        color: #64748b;
      }
      .phone-row svg,
      .header-actions svg,
      .card-title-row svg {
        width: 14px;
        height: 14px;
      }
      .header-actions {
        display: flex;
        align-items: center;
        gap: 0.6rem;
      }
      .btn-edit,
      .btn-delete,
      .btn-cancel {
        height: 34px;
        padding: 0 0.9rem;
        border-radius: 7px;
        font-size: 0.82rem;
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
        display: flex;
        align-items: center;
        gap: 0.25rem;
        padding: 0 1.75rem;
        border-top: 1px solid #f1f5f9;
        overflow-x: auto;
      }
      .tab-item {
        background: transparent;
        border: none;
        border-bottom: 2px solid transparent;
        padding: 0.7rem 1rem;
        font-size: 0.8rem;
        font-weight: 500;
        color: #64748b;
        cursor: pointer;
        white-space: nowrap;
      }
      .tab-item:hover {
        color: #0f172a;
      }
      .tab-item.active {
        color: #4f46e5;
        font-weight: 600;
        border-bottom-color: #4f46e5;
      }
      .detail-body {
        padding: 1.5rem 1.75rem;
        display: flex;
        flex-direction: column;
        gap: 1.15rem;
      }
      .info-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 1.35rem 1.5rem;
      }
      .card-title-row {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        color: #475569;
        margin-bottom: 0.75rem;
      }
      .card-title-row h2,
      .profile-head h2 {
        margin: 0;
        font-size: 0.92rem;
        font-weight: 700;
        color: #0f172a;
      }
      .priority-tag {
        font-size: 0.76rem;
        font-weight: 600;
        color: #334155;
        margin-bottom: 0.65rem;
      }
      .kv-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0 2.5rem;
      }
      .kv-item {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        padding: 0.65rem 0;
        border-bottom: 1px solid #f1f5f9;
        font-size: 0.8rem;
      }
      .full-row {
        grid-column: 1 / -1;
        border-bottom: none;
      }
      .kv-label {
        font-size: 0.7rem;
        font-weight: 600;
        color: #64748b;
        letter-spacing: 0.03em;
      }
      .kv-value {
        font-weight: 600;
        color: #0f172a;
      }
      .profile-head {
        display: flex;
        align-items: center;
        gap: 0.85rem;
        margin-bottom: 1rem;
      }
      .profile-icon-box {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        background: #eef2ff;
        color: #4f46e5;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .profile-icon-box svg {
        width: 18px;
        height: 18px;
      }
      .card-sub {
        margin: 0.15rem 0 0;
        font-size: 0.76rem;
        color: #64748b;
      }
      .empty-summary-box {
        border: 1px dashed #cbd5e1;
        border-radius: 8px;
        background: #f8fafc;
        padding: 2rem 1rem;
        text-align: center;
      }
      .doc-circle {
        width: 38px;
        height: 38px;
        margin: 0 auto 0.65rem;
        border-radius: 9999px;
        background: #e0e7ff;
        color: #4f46e5;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .doc-circle svg {
        width: 18px;
        height: 18px;
      }
      .empty-title {
        margin: 0;
        font-size: 0.85rem;
        font-weight: 600;
        color: #1e293b;
      }
      .empty-sub {
        margin: 0.25rem 0 0;
        font-size: 0.76rem;
        color: #64748b;
      }
      .summary-notes {
        margin: 0;
        font-size: 0.86rem;
        color: #1e293b;
        text-align: left;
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
        font-size: 1.05rem;
        font-weight: 700;
      }
      .confirm-dialog p {
        margin: 0 0 1.25rem;
        font-size: 0.88rem;
        color: #475569;
      }
      .confirm-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.6rem;
      }
      .btn-delete-solid {
        height: 34px;
        padding: 0 0.95rem;
        border-radius: 7px;
        border: none;
        background: #dc2626;
        color: #ffffff;
        font-size: 0.82rem;
        font-weight: 600;
        cursor: pointer;
      }
      .btn-delete-solid:hover:not(:disabled) {
        background: #b91c1c;
      }
      @media (max-width: 768px) {
        .kv-grid {
          grid-template-columns: 1fr;
        }
        .header-inner,
        .tabs-bar,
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

  readonly lead = signal<Lead | undefined>(undefined);
  readonly confirmDeleteOpen = signal(false);
  readonly deleting = signal(false);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      void this.router.navigate(['/leads']);
      return;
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
