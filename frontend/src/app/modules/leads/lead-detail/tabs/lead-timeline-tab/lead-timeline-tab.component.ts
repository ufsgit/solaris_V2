import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { Lead } from '../../../lead.model';

@Component({
  selector: 'app-lead-timeline-tab',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="tab-card">
      <div class="section-head">
        <div class="head-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
        </div>
        <div>
          <h2>Activity Timeline</h2>
          <p>Chronological history of status updates and follow-ups for {{ lead.leadName }}</p>
        </div>
      </div>

      <div class="timeline-list">
        @if (lead.followUpDate) {
          <div class="timeline-item">
            <span class="tl-dot dot-upcoming"></span>
            <div class="tl-content">
              <div class="tl-top">
                <span class="tl-title">Scheduled Follow-up</span>
                <span class="tl-date">{{ formatDateTime(lead.followUpDate) }}</span>
              </div>
              <p class="tl-desc">
                Assigned to <strong>{{ lead.assignedTo || 'Unassigned' }}</strong>
                @if (lead.lossReason) {
                  — {{ lead.lossReason }}
                }
              </p>
            </div>
          </div>
        }

        @if (lead.statusName) {
          <div class="timeline-item">
            <span class="tl-dot dot-status"></span>
            <div class="tl-content">
              <div class="tl-top">
                <span class="tl-title">Current Status: {{ lead.statusName }}</span>
                <span class="tl-date">{{ formatDateTime(lead.updatedAt) || lead.dateAdded }}</span>
              </div>
              <p class="tl-desc">
                Priority: <strong>{{ lead.priority || 'Not set' }}</strong>
              </p>
            </div>
          </div>
        }

        <div class="timeline-item">
          <span class="tl-dot dot-created"></span>
          <div class="tl-content">
            <div class="tl-top">
              <span class="tl-title">Lead Created ({{ lead.leadCode }})</span>
              <span class="tl-date">{{ formatDateTime(lead.createdAt) || lead.dateAdded }}</span>
            </div>
            <p class="tl-desc">
              Lead record created for <strong>{{ lead.leadName }}</strong> ({{ lead.phoneNumber }}).
            </p>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .tab-card {
        background: var(--color-surface, #ffffff);
        border: 1px solid var(--color-border, #e2e8f0);
        border-radius: 10px;
        padding: 1.35rem 1.5rem;
      }
      .section-head {
        display: flex;
        align-items: center;
        gap: 0.85rem;
        margin-bottom: 1.25rem;
        padding-bottom: 0.85rem;
        border-bottom: 1px solid var(--color-border, #f1f5f9);
      }
      .head-icon {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        background: var(--color-primary-soft, #eef2ff);
        color: var(--color-primary, #4f46e5);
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
        color: var(--color-text, #0f172a);
      }
      .section-head p {
        margin: 0.15rem 0 0;
        font-size: 0.76rem;
        color: var(--color-text-muted, #64748b);
      }
      .timeline-list {
        position: relative;
        padding-left: 1.25rem;
        display: flex;
        flex-direction: column;
        gap: 1.1rem;
      }
      .timeline-list::before {
        content: '';
        position: absolute;
        left: 5px;
        top: 6px;
        bottom: 6px;
        width: 2px;
        background: var(--color-border, #e2e8f0);
      }
      .timeline-item {
        position: relative;
      }
      .tl-dot {
        position: absolute;
        left: -1.25rem;
        top: 4px;
        width: 12px;
        height: 12px;
        border-radius: 9999px;
        border: 2px solid var(--color-surface, #ffffff);
      }
      .dot-upcoming {
        background: #d97706;
      }
      .dot-status {
        background: #4f46e5;
      }
      .dot-created {
        background: #10b981;
      }
      .tl-content {
        background: var(--color-surface-subtle, #f8fafc);
        border: 1px solid var(--color-border, #f1f5f9);
        border-radius: 8px;
        padding: 0.75rem 1rem;
      }
      .tl-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        flex-wrap: wrap;
      }
      .tl-title {
        font-size: 0.82rem;
        font-weight: 700;
        color: var(--color-text, #0f172a);
      }
      .tl-date {
        font-size: 0.72rem;
        color: var(--color-text-muted, #64748b);
      }
      .tl-desc {
        margin: 0.3rem 0 0;
        font-size: 0.78rem;
        color: var(--color-text-muted, #475569);
      }
    `,
  ],
})
export class LeadTimelineTabComponent {
  @Input({ required: true }) lead!: Lead;

  formatDateTime(raw?: string): string {
    if (!raw) return '';
    const dt = new Date(raw);
    if (Number.isNaN(dt.getTime())) return raw.replace('T', ' ');
    return dt.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
}
