import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';
import {
  DropdownOption,
  DropdownSelectComponent,
} from '../../../shared/components/dropdown-select/dropdown-select.component';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';

@Component({
  selector: 'app-ef-mapping-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownSelectComponent, DropdownComponent, ActionButtonComponent],
  template: `
    @if (open) {
      <div class="efcf-modal-backdrop" (click)="close.emit()">
        <div class="efcf-modal" (click)="$event.stopPropagation()">
          <div class="efcf-modal-head">
            <h3>{{ mapping ? 'Edit Mapping' : 'Assign Custom Field' }}</h3>
            <button type="button" class="efcf-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="efcf-modal-body" (ngSubmit)="onSubmit()">
            <div class="efcf-field">
              <span>Enquiry For</span>
              <app-dropdown-select
                type="enquiry_for"
                [multiSelect]="false"
                placeholder="-- Select Enquiry For --"
                [selectedItems]="selectedEf"
                (selectionChange)="selectedEf = $event"
              />
            </div>

            <div class="efcf-field">
              <span>Custom Field</span>
              <app-dropdown
                [staticOptions]="customFieldOptions"
                placeholder="-- Select Custom Field --"
                [selectedItems]="selectedFieldItems"
                (selectionChange)="selectedFieldId = $event[0].id"
              />
            </div>

            <div class="efcf-modal-actions">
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
                [disabled]="saving || !selectedEf.length || !selectedFieldId"
                [label]="mapping ? 'Update' : 'Assign'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .efcf-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .efcf-modal {
        width: 100%;
        max-width: 480px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .efcf-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .efcf-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .efcf-close-btn {
        border: none;
        background: transparent;
        font-size: 1rem;
        cursor: pointer;
        padding: 4px 8px;
      }
      .efcf-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .efcf-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.86rem;
        font-weight: 500;
      }
      .efcf-field select {
        height: 40px;
        padding: 0 12px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--surface-card, #ffffff);
        color: inherit;
      }
      .efcf-modal-actions {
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
export class EfMappingModalComponent implements OnChanges {
  @Input() open = false;
  @Input() saving = false;
  @Input() allFields: any[] = [];

  get customFieldOptions(): SingleDropdownOption[] {
    return this.allFields.map((f) => ({
      id: Number(f.fieldId),
      label: `${f.sectionName ? f.sectionName + ' - ' : ''}${f.fieldLabel} (${f.fieldName})`,
    }));
  }

  get selectedFieldItems(): SingleDropdownOption[] {
    if (!this.selectedFieldId) return [];
    const found = this.customFieldOptions.find((o) => o.id === Number(this.selectedFieldId));
    return found ? [found] : [];
  }
  @Input() mapping: { efCustomFieldId: number; efId: number; efName: string; fieldId: number } | null = null;

  @Output() readonly close = new EventEmitter<void>();
  @Output() readonly save = new EventEmitter<{ efId: number; efName: string; fieldId: number }>();

  selectedEf: DropdownOption[] = [];
  selectedFieldId: number | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['open'] && !changes['mapping']) return;

    if (this.mapping) {
      this.selectedEf = [{ id: this.mapping.efId, label: this.mapping.efName }];
      this.selectedFieldId = this.mapping.fieldId;
    } else {
      this.selectedEf = [];
      this.selectedFieldId = null;
    }
  }

  onSubmit(): void {
    const ef = this.selectedEf[0];
    if (!ef || !this.selectedFieldId) return;
    this.save.emit({
      efId: ef.id,
      efName: ef.label,
      fieldId: this.selectedFieldId,
    });
  }
}

