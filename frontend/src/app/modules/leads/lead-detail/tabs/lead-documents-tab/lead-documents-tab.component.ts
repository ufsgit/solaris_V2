import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { Lead } from '../../../lead.model';

@Component({
  selector: 'app-lead-documents-tab',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="tab-card">
      <div class="section-head">
        <div class="head-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          </svg>
        </div>
        <div>
          <h2>Lead Documents</h2>
          <p>Uploaded files, verification documents, and attachments for {{ lead.leadName }}</p>
        </div>
      </div>

      <div class="empty-box">
        <div class="empty-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6" />
          </svg>
        </div>
        <p class="empty-title">No documents uploaded yet</p>
        <p class="empty-sub">Documents associated with {{ lead.leadName }} ({{ lead.leadCode }}) will appear here.</p>
      </div>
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
        gap: 0.85rem;
        margin-bottom: 1.1rem;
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
export class LeadDocumentsTabComponent {
  @Input({ required: true }) lead!: Lead;
}
