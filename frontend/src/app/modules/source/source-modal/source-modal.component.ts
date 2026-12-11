import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LeadSource, SaveSourcePayload } from '../../../models/source.model';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';

@Component({
  selector: 'app-source-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent],
  template: `
    @if (open) {
      <div class="src-modal-backdrop" (click)="close.emit()">
        <div class="src-modal" (click)="$event.stopPropagation()">
          <div class="src-modal-head">
            <h3>{{ source ? 'Edit Source' : 'Add Source' }}</h3>
            <button type="button" class="src-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="src-modal-body" (ngSubmit)="onSubmit()">
            <label class="src-field">
              <span>Source Name</span>
              <input
                type="text"
                [(ngModel)]="sourceName"
                name="sourceName"
                placeholder="Enter source name"
                maxlength="100"
                required
              />
            </label>

            <label class="src-field">
              <span>Sort Order</span>
              <input
                type="number"
                [(ngModel)]="sortOrder"
                name="sortOrder"
                placeholder="0"
              />
            </label>

            <label class="src-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="src-modal-actions">
              <app-action-button
                variant="secondary"
                [fullWidth]="false"
                label="Cancel"
                (pressed)="close.emit()"
              ></app-action-button>
              <app-action-button
                type="submit"
                variant="primary"
                [fullWidth]="false"
                [disabled]="saving"
                [label]="source ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .src-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .src-modal {
        width: 100%;
        max-width: 440px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .src-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .src-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .src-close-btn {
        border: none;
        background: transparent;
        font-size: 1rem;
        cursor: pointer;
        padding: 4px 8px;
      }
      .src-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .src-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.86rem;
        font-weight: 500;
      }
      .src-field input {
        padding: 9px 12px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--surface-card, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .src-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.88rem;
      }
      .src-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 6px;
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
      .btn-primary {
        background: var(--accent, #2563eb);
        border-color: var(--accent, #2563eb);
        color: #ffffff;
      }
    `,
  ],
})
export class SourceModalComponent implements OnChanges {
  @Input() open = false;
  @Input() saving = false;
  @Input() source: LeadSource | null = null;

  @Output() readonly close = new EventEmitter<void>();
  @Output() readonly save = new EventEmitter<SaveSourcePayload>();

  sourceName = '';
  sortOrder: number | null = 0;
  isActive = true;

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['open'] && !changes['source']) return;

    if (this.source) {
      this.sourceName = this.source.sourceName;
      this.sortOrder = this.source.sortOrder;
      this.isActive = this.source.isActive;
    } else {
      this.sourceName = '';
      this.sortOrder = 0;
      this.isActive = true;
    }
  }

  onSubmit(): void {
    const name = this.sourceName.trim();
    if (!name) return;

    const parsedOrder =
      this.sortOrder === null || this.sortOrder === ('' as unknown)
        ? 0
        : Number(this.sortOrder);

    this.save.emit({
      sourceName: name,
      sortOrder: Number.isNaN(parsedOrder) ? 0 : parsedOrder,
      isActive: this.isActive,
    });
  }
}
