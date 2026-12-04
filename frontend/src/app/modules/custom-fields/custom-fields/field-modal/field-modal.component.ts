import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CustomField,
  CustomFieldType,
  SaveFieldPayload,
} from '../../../../models/custom-fields.model';

@Component({
  selector: 'app-field-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (open) {
      <div class="cf-modal-backdrop" (click)="close.emit()">
        <div class="cf-modal" (click)="$event.stopPropagation()">
          <div class="cf-modal-head">
            <h3>{{ field ? 'Edit Custom Field' : 'Add Custom Field' }}</h3>
            <button type="button" class="cf-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="cf-modal-body" (ngSubmit)="onSubmit()">
            <label class="cf-field">
              <span>Field Label</span>
              <input
                type="text"
                [(ngModel)]="fieldLabel"
                name="fieldLabel"
                placeholder="Enter field label"
                required
              />
            </label>

            <label class="cf-field">
              <span>Field Key</span>
              <input
                type="text"
                [(ngModel)]="fieldName"
                name="fieldName"
                placeholder="e.g. roof_area"
                required
              />
            </label>

            <label class="cf-field">
              <span>Field Type</span>
              <select [(ngModel)]="fieldType" name="fieldType">
                @for (type of fieldTypes; track type) {
                  <option [value]="type">{{ type }}</option>
                }
              </select>
            </label>

            @if (isChoiceType) {
              <label class="cf-field">
                <span>Options (comma separated, in order)</span>
                <input
                  type="text"
                  [(ngModel)]="optionsCsv"
                  name="optionsCsv"
                  placeholder="e.g. Option 1, Option 2, Option 3"
                />
              </label>
            }

            <label class="cf-field">
              <span>Sort Order</span>
              <input
                type="number"
                [(ngModel)]="sortOrder"
                name="sortOrder"
                placeholder="Enter sort order"
              />
            </label>

            <div class="cf-checks">
              <label class="cf-check">
                <input type="checkbox" [(ngModel)]="isRequired" name="isRequired" />
                Required
              </label>
              <label class="cf-check">
                <input type="checkbox" [(ngModel)]="isDuplicateCheck" name="isDuplicateCheck" />
                Duplicate Check
              </label>
              <label class="cf-check">
                <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
                Active
              </label>
            </div>

            <div class="cf-modal-actions">
              <button type="button" (click)="close.emit()">Cancel</button>
              <button type="submit" class="btn-primary" [disabled]="saving">
                {{ field ? 'Update' : 'Save' }}
              </button>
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
        max-width: 460px;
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
        gap: 12px;
      }
      .cf-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.86rem;
        font-weight: 500;
      }
      .cf-field input,
      .cf-field select {
        padding: 9px 12px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--surface-card, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .cf-checks {
        display: flex;
        flex-wrap: wrap;
        gap: 14px;
      }
      .cf-check {
        display: inline-flex;
        align-items: center;
        gap: 6px;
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
export class FieldModalComponent implements OnChanges {
  @Input() open = false;
  @Input() saving = false;
  @Input() sectionId = 0;
  @Input() field: CustomField | null = null;

  @Output() readonly close = new EventEmitter<void>();
  @Output() readonly save = new EventEmitter<SaveFieldPayload>();

  readonly fieldTypes: CustomFieldType[] = [
    'text',
    'number',
    'date',
    'textarea',
    'select',
    'multiselect',
    'checkbox',
    'radio',
  ];

  fieldLabel = '';
  fieldName = '';
  fieldType: CustomFieldType | string = 'text';
  sortOrder: number | null = null;
  isRequired = false;
  isDuplicateCheck = false;
  isActive = true;
  optionsCsv = '';

  get isChoiceType(): boolean {
    return (
      this.fieldType === 'select' ||
      this.fieldType === 'multiselect' ||
      this.fieldType === 'radio'
    );
  }

  ngOnChanges(): void {
    if (this.field) {
      this.fieldLabel = this.field.fieldLabel;
      this.fieldName = this.field.fieldName;
      this.fieldType = this.field.fieldType;
      this.sortOrder = this.field.sortOrder;
      this.isRequired = this.field.isRequired;
      this.isDuplicateCheck = this.field.isDuplicateCheck;
      this.isActive = this.field.isActive;
      this.optionsCsv = this.field.optionsCsv || '';
    } else {
      this.fieldLabel = '';
      this.fieldName = '';
      this.fieldType = 'text';
      this.sortOrder = null;
      this.isRequired = false;
      this.isDuplicateCheck = false;
      this.isActive = true;
      this.optionsCsv = '';
    }
  }

  onSubmit(): void {
    const label = this.fieldLabel.trim();
    const name = this.fieldName.trim();
    if (!label || !name || !this.sectionId) return;

    this.save.emit({
      fieldName: name,
      fieldLabel: label,
      fieldType: this.fieldType,
      sectionId: this.sectionId,
      sortOrder: this.sortOrder === null ? 0 : Number(this.sortOrder) || 0,
      isRequired: this.isRequired,
      isDuplicateCheck: this.isDuplicateCheck,
      isActive: this.isActive,
      optionsCsv: this.isChoiceType ? this.optionsCsv : '',
    });
  }
}

