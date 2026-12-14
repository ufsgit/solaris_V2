import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

export type BadgeVariant = 'primary' | 'success' | 'warning' | 'danger' | 'neutral';

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="shared-badge" [ngClass]="'badge-' + variant">
      {{ label }}
    </span>
  `,
  styles: [
    `
      .shared-badge {
        display: inline-flex;
        align-items: center;
        padding: 3px 10px;
        border-radius: 9999px;
        font-size: 0.75rem;
        font-weight: 600;
        line-height: 1.2;
        white-space: nowrap;
      }
      .badge-primary {
        background: var(--primary-soft, #eff6ff);
        color: var(--primary-color, #2563eb);
        border: 1px solid var(--primary-border, #bfdbfe);
      }
      .badge-success {
        background: #ecfdf5;
        color: #059669;
        border: 1px solid #a7f3d0;
      }
      .badge-warning {
        background: #fffbeb;
        color: #d97706;
        border: 1px solid #fde68a;
      }
      .badge-danger {
        background: #fef2f2;
        color: #dc2626;
        border: 1px solid #fecaca;
      }
      .badge-neutral {
        background: #f1f5f9;
        color: #475569;
        border: 1px solid #e2e8f0;
      }
    `,
  ],
})
export class BadgeComponent {
  @Input() label = '';
  @Input() variant: BadgeVariant = 'neutral';
}

