import { CommonModule } from '@angular/common';
import { Component, Input, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Lead } from '../../../lead.model';

@Component({
  selector: 'app-lead-tasks-tab',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="tab-card">
      <div class="section-head">
        <div class="head-left">
          <div class="head-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <div>
            <h2>Lead Tasks</h2>
            <p>Assigned follow-ups and action items for {{ lead.leadName }}</p>
          </div>
        </div>

        <button type="button" class="create-task-btn" (click)="openCreateTask()">
          + Created Task
        </button>
      </div>

      @if (lead.followUpDate || lead.isFollow) {
        <div class="task-row">
          <div class="task-main">
            <span class="task-badge">Follow-up</span>
            <span class="task-title">Follow up with {{ lead.leadName }}</span>
            @if (lead.lossReason) {
              <p class="task-notes">{{ lead.lossReason }}</p>
            }
          </div>
          <div class="task-meta">
            <span>Assignee: <strong>{{ lead.assignedTo || 'Unassigned' }}</strong></span>
            <span>Due: <strong>{{ lead.followUpDate ? lead.followUpDate.slice(0, 10) : lead.dateAdded }}</strong></span>
          </div>
        </div>
      } @else {
        <div class="empty-box">
          <div class="empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <p class="empty-title">No pending tasks</p>
          <p class="empty-sub">Scheduled follow-up tasks for {{ lead.leadName }} will appear here.</p>
        </div>
      }
    </section>
  `,
  styles: [
    `
      .tab-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 1.35rem 1.5rem;
      }
      .section-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.85rem;
        margin-bottom: 1.1rem;
        flex-wrap: wrap;
      }
      .head-left {
        display: flex;
        align-items: center;
        gap: 0.85rem;
      }
      .create-task-btn {
        height: 34px;
        padding: 0 0.95rem;
        border: none;
        border-radius: 8px;
        background: var(--color-primary, #2563eb);
        color: #ffffff;
        font-size: 0.8rem;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.15s ease;
      }
      .create-task-btn:hover {
        background: var(--color-primary-hover, #1d4ed8);
      }
      .head-icon {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        background: #eef2ff;
        color: #4f46e5;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .head-icon svg {
        width: 18px;
        height: 18px;
      }
      .section-head h2 {
        margin: 0;
        font-size: 0.92rem;
        font-weight: 700;
        color: #0f172a;
      }
      .section-head p {
        margin: 0.15rem 0 0;
        font-size: 0.76rem;
        color: #64748b;
      }
      .task-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.9rem 1.1rem;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        background: #f8fafc;
        flex-wrap: wrap;
      }
      .task-badge {
        display: inline-block;
        background: #eef2ff;
        color: #4f46e5;
        font-size: 0.68rem;
        font-weight: 700;
        padding: 0.15rem 0.5rem;
        border-radius: 5px;
        margin-right: 0.55rem;
      }
      .task-title {
        font-size: 0.84rem;
        font-weight: 700;
        color: #0f172a;
      }
      .task-notes {
        margin: 0.3rem 0 0;
        font-size: 0.76rem;
        color: #475569;
      }
      .task-meta {
        display: flex;
        align-items: center;
        gap: 1.15rem;
        font-size: 0.76rem;
        color: #64748b;
      }
      .empty-box {
        border: 1px dashed #cbd5e1;
        border-radius: 8px;
        background: #f8fafc;
        padding: 2.25rem 1rem;
        text-align: center;
      }
      .empty-icon {
        width: 38px;
        height: 38px;
        margin: 0 auto 0.6rem;
        border-radius: 9999px;
        background: #e0e7ff;
        color: #4f46e5;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .empty-icon svg {
        width: 18px;
        height: 18px;
      }
      .empty-title {
        margin: 0;
        font-size: 0.84rem;
        font-weight: 600;
        color: #1e293b;
      }
      .empty-sub {
        margin: 0.25rem 0 0;
        font-size: 0.75rem;
        color: #64748b;
      }
    `,
  ],
})
export class LeadTasksTabComponent {
  private readonly router = inject(Router);

  @Input({ required: true }) lead!: Lead;

  openCreateTask(): void {
    void this.router.navigate(['/tasks/add-task'], {
      state: { returnUrl: this.router.url },
    });
  }
}
