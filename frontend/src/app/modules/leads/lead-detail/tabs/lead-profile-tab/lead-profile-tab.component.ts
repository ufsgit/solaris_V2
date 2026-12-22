import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { Lead } from '../../../lead.model';

@Component({
  selector: 'app-lead-profile-tab',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="info-card">
      <div class="profile-head">
        <div class="profile-icon-box" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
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

      @if (lead.priority) {
        <div class="priority-tag">{{ lead.priority }}</div>
      }

      <div class="kv-grid">
        <div class="kv-item">
          <span class="kv-label">ASSIGNEE / AGENT :</span>
          <span class="kv-value">{{ lead.assignedTo || '-' }}</span>
        </div>
        <div class="kv-item">
          <span class="kv-label">DUE DATE :</span>
          <span class="kv-value">{{ lead.followUpDate ? formatDate(lead.followUpDate) : (lead.dateAdded || '-') }}</span>
        </div>
        <div class="kv-item">
          <span class="kv-label">LEAD STATUS :</span>
          <span class="kv-value">{{ lead.statusName || '-' }}</span>
        </div>
        <div class="kv-item">
          <span class="kv-label">LEAD ID :</span>
          <span class="kv-value">{{ lead.leadCode }}</span>
        </div>
        <div class="kv-item">
          <span class="kv-label">PHONE :</span>
          <span class="kv-value">{{ lead.countryCode ? lead.countryCode + ' ' : '' }}{{ lead.phoneNumber || '-' }}</span>
        </div>
        <div class="kv-item">
          <span class="kv-label">EMAIL :</span>
          <span class="kv-value">{{ lead.email || 'No mail' }}</span>
        </div>
        <div class="kv-item">
          <span class="kv-label">ENQUIRY FOR :</span>
          <span class="kv-value">{{ lead.enquiryForName || '-' }}</span>
        </div>
        <div class="kv-item">
          <span class="kv-label">BRANCH / DEPT :</span>
          <span class="kv-value">{{ lead.branchName || '-' }}{{ lead.departmentName ? ' / ' + lead.departmentName : '' }}</span>
        </div>
        <div class="kv-item full-row">
          <span class="kv-label">ADDRESS :</span>
          <span class="kv-value">{{ lead.address || 'No address added' }}</span>
        </div>
        @if (lead.lossReason) {
          <div class="kv-item full-row">
            <span class="kv-label">REMARKS / NOTES :</span>
            <span class="kv-value">{{ lead.lossReason }}</span>
          </div>
        }
      </div>
    </section>
  `,
  styles: [
    `
      .info-card {
        background: var(--color-surface, #ffffff);
        border: 1px solid var(--color-border, #e2e8f0);
        border-radius: 10px;
        padding: 1.35rem 1.5rem;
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
        background: var(--color-primary-soft, #eef2ff);
        color: var(--color-primary, #4f46e5);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .profile-icon-box svg {
        width: 18px;
        height: 18px;
      }
      .profile-head h2 {
        margin: 0;
        font-size: 0.92rem;
        font-weight: 700;
        color: var(--color-text, #0f172a);
      }
      .card-sub {
        margin: 0.15rem 0 0;
        font-size: 0.76rem;
        color: var(--color-text-muted, #64748b);
      }
      .priority-tag {
        font-size: 0.76rem;
        font-weight: 600;
        color: var(--color-text, #334155);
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
        border-bottom: 1px solid var(--color-border, #f1f5f9);
        font-size: 0.8rem;
      }
      .full-row {
        grid-column: 1 / -1;
      }
      .kv-item:last-child {
        border-bottom: none;
      }
      .kv-label {
        font-size: 0.7rem;
        font-weight: 600;
        color: var(--color-text-muted, #64748b);
        letter-spacing: 0.03em;
      }
      .kv-value {
        font-weight: 600;
        color: var(--color-text, #0f172a);
      }
      @media (max-width: 768px) {
        .kv-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class LeadProfileTabComponent {
  @Input({ required: true }) lead!: Lead;

  formatDate(value: string): string {
    return value.slice(0, 10);
  }
}
