import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CustomFieldSection, SaveSectionPayload } from '../../../../models/custom-fields.model';
import { ActionButtonComponent } from '../../../../shared/components/action-button/action-button.component';

@Component({
  selector: 'app-section-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent],
  template: `
    @if (open) {
      <div class="cf-modal-backdrop" (click)="close.emit()">
        <div class="cf-modal" (click)="$event.stopPropagation()">
          <div class="cf-modal-head">
            <h3>{{ section ? 'Edit Section' : 'Add Section' }}</h3>
            <button type="button" class="cf-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="cf-modal-body" (ngSubmit)="onSubmit()">
            <label class="cf-field">
              <span>Section Name</span>
              <input
                type="text"
                [(ngModel)]="sectionName"
                name="sectionName"
                placeholder="Enter section name"
                required
              />
            </label>

            <label class="cf-field">
              <span>Sort Order</span>
              <input
                type="number"
                [(ngModel)]="sortOrder"
                name="sortOrder"
                placeholder="0"
              />
            </label>

            <label class="cf-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="cf-modal-actions">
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
                [label]="section ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .cf-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .cf-modal {
        width: 100%;
        max-width: 440px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .cf-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .cf-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .cf-close-btn {
        border: none;
        background: transparent;
        font-size: 1rem;
        cursor: pointer;
        padding: 4px 8px;
      }
      .cf-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .cf-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.86rem;
        font-weight: 500;
      }
      .cf-field input {
        padding: 9px 12px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--surface-card, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .cf-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.88rem;
      }
      .cf-modal-actions {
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
export class SectionModalComponent implements OnChanges {
  @Input() open = false;
  @Input() saving = false;
  @Input() section: CustomFieldSection | null = null;

  @Output() readonly close = new EventEmitter<void>();
  @Output() readonly save = new EventEmitter<SaveSectionPayload>();

  sectionName = '';
  sortOrder: number | null = null;
  isActive = true;

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['open'] && !changes['section']) return;

    if (this.section) {
      this.sectionName = this.section.sectionName;
      this.sortOrder = this.section.sortOrder;
      this.isActive = this.section.isActive;
    } else {
      this.sectionName = '';
      this.sortOrder = null;
      this.isActive = true;
    }
  }

  onSubmit(): void {
    const name = this.sectionName.trim();
    if (!name) return;

    const parsedOrder =
      this.sortOrder === null || this.sortOrder === ('' as unknown)
        ? null
        : Number(this.sortOrder);

    this.save.emit({
      sectionName: name,
      sortOrder: Number.isNaN(parsedOrder) ? null : parsedOrder,
      isActive: this.isActive,
    });
  }
}

