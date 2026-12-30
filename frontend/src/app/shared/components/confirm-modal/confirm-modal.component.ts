import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (open) {
      <div class="cm-backdrop" (click)="cancel.emit()">
        <div class="cm-dialog" (click)="$event.stopPropagation()">
          <div class="cm-head">
            <h3>{{ title }}</h3>
            <button type="button" class="cm-close" (click)="cancel.emit()">✕</button>
          </div>
          <p class="cm-message">{{ message }}</p>
          <div class="cm-actions">
            <button type="button" (click)="cancel.emit()">{{ cancelLabel }}</button>
            <button
              type="button"
              class="cm-confirm"
              [disabled]="loading"
              (click)="confirm.emit()"
            >
              {{ confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .cm-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1200;
        padding: 16px;
      }
      .cm-dialog {
        width: 100%;
        max-width: 400px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .cm-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 10px;
      }
      .cm-head h3 {
        margin: 0;
        font-size: 1.05rem;
        font-weight: 600;
      }
      .cm-close {
        border: none;
        background: transparent;
        font-size: 1rem;
        cursor: pointer;
        padding: 4px 8px;
      }
      .cm-message {
        margin: 0 0 18px;
        font-size: 0.9rem;
        color: var(--text-muted, #475569);
      }
      .cm-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      button {
        padding: 8px 14px;
        border-radius: 8px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        background: var(--surface-card, #ffffff);
        color: inherit;
        font-size: 0.86rem;
        cursor: pointer;
      }
      .cm-confirm {
        background: #dc2626;
        border-color: #dc2626;
        color: #ffffff;
      }
    `,
  ],
})
export class ConfirmModalComponent {
  @Input() open = false;
  @Input() loading = false;
  @Input() title = 'Confirm Delete';
  @Input() message = 'Are you sure you want to delete this item?';
  @Input() confirmLabel = 'Delete';
  @Input() cancelLabel = 'Cancel';

  @Output() readonly confirm = new EventEmitter<void>();
  @Output() readonly cancel = new EventEmitter<void>();
}

