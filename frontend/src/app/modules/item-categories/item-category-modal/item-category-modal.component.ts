import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ItemCategory, SaveItemCategoryPayload } from '../../../models/item-category.model';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';

@Component({
  selector: 'app-item-category-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent],
  template: `
    @if (open) {
      <div class="ic-modal-backdrop" (click)="close.emit()">
        <div class="ic-modal" (click)="$event.stopPropagation()">
          <div class="ic-modal-head">
            <h3>{{ category ? 'Edit Item Category' : 'Add Item Category' }}</h3>
            <button
              type="button"
              class="ic-close-btn"
              (click)="close.emit()"
              aria-label="Close modal"
            >
              ✕
            </button>
          </div>

          <form class="ic-modal-body" (ngSubmit)="onSubmit()">
            <label class="ic-field">
              <span>Category Name</span>
              <input
                type="text"
                [(ngModel)]="name"
                name="name"
                placeholder="Enter category name"
                maxlength="255"
                required
              />
            </label>

            <label class="ic-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="ic-modal-actions">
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
                [label]="category ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .ic-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .ic-modal {
        width: 100%;
        max-width: 440px;
        background: var(--color-surface, #ffffff);
        color: var(--color-text, #0f172a);
        border: 1px solid var(--color-border, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.25);
      }
      .ic-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .ic-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .ic-close-btn {
        border: none;
        background: transparent;
        color: var(--color-text-muted, #64748b);
        font-size: 1rem;
        cursor: pointer;
        padding: 4px 8px;
      }
      .ic-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .ic-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.86rem;
        font-weight: 500;
      }
      .ic-field input {
        padding: 9px 12px;
        border: 1px solid var(--color-border, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .ic-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.88rem;
      }
      .ic-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 6px;
      }
    `,
  ],
})
export class ItemCategoryModalComponent implements OnChanges {
  @Input() open = false;
  @Input() saving = false;
  @Input() category: ItemCategory | null = null;

  @Output() readonly close = new EventEmitter<void>();
  @Output() readonly save = new EventEmitter<SaveItemCategoryPayload>();

  name = '';
  isActive = true;

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['open'] && !changes['category']) return;

    if (this.category) {
      this.name = this.category.name;
      this.isActive = this.category.isActive;
    } else {
      this.name = '';
      this.isActive = true;
    }
  }

  onSubmit(): void {
    const trimmed = this.name.trim();
    if (!trimmed) return;

    this.save.emit({
      name: trimmed,
      isActive: this.isActive,
    });
  }
}
