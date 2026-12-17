import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CustomField,
  CustomFieldType,
  SaveFieldPayload,
} from '../../../../models/custom-fields.model';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../../shared/components/dropdown/dropdown.component';
import { ActionButtonComponent } from '../../../../shared/components/action-button/action-button.component';

@Component({
  selector: 'app-field-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent, ActionButtonComponent],
  template: `
    @if (open) {
      <div class="cf-modal-backdrop" (click)="close.emit()">
        <div class="cf-modal" (click)="$event.stopPropagation()">
          <div class="cf-modal-head">
            <h3>{{ field ? 'Edit Custom Field' : 'Add Custom Field' }}</h3>
            <button type="button" class="cf-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="cf-modal-body" (ngSubmit)="onSubmit()">
            @if (!isSystemField) {
              <div class="cf-field">
                <span>Section Label</span>
                <app-dropdown
                  type="custom_field_section"
                  placeholder="-- Select Section --"
                  [selectedItems]="selectedSectionItems"
                  (selectionChange)="onSectionSelect($event)"
                />
              </div>
            }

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

            @if (!isSystemField) {
              <div class="cf-field">
                <span>Field Type</span>
                <app-dropdown
                  type="custom_field_type"
                  placeholder="-- Select Field Type --"
                  [selectedItems]="selectedFieldTypeItems"
                  (selectionChange)="onFieldTypeSelect($event)"
                />
              </div>
            }

            @if (!isSystemField && isChoiceType) {
              <div class="cf-field">
                <span>Options</span>
                <div class="cf-opt-add">
                  <input
                    type="text"
                    [(ngModel)]="newOptionText"
                    name="newOptionText"
                    placeholder="Enter option and click Add"
                    (keydown.enter)="$event.preventDefault(); addOption()"
                  />
                  <app-action-button
                    variant="primary"
                    size="sm"
                    [fullWidth]="false"
                    label="+ Add"
                    (pressed)="addOption()"
                  ></app-action-button>
                </div>

                @if (optionsList.length > 0) {
                  <div class="cf-opt-list">
                    @for (opt of optionsList; track $index) {
                      <div class="cf-opt-item">
                        <span class="cf-opt-order">{{ $index + 1 }}.</span>
                        <input
                          type="text"
                          [(ngModel)]="optionsList[$index].optionLabel"
                          [name]="'opt_' + $index"
                        />
                        <button
                          type="button"
                          class="cf-opt-remove"
                          (click)="removeOption($index)"
                        >
                          ✕
                        </button>
                      </div>
                    }
                  </div>
                }
              </div>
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
              @if (!isSystemField && hasRequired) {
                <label class="cf-check">
                  <input type="checkbox" [(ngModel)]="isRequired" name="isRequired" />
                  Required
                </label>
              }
              @if (!isSystemField && hasDuplicateCheck) {
                <label class="cf-check">
                  <input type="checkbox" [(ngModel)]="isDuplicateCheck" name="isDuplicateCheck" />
                  Duplicate Check
                </label>
              }
              @if (!isSystemField && hasSearchOptimized) {
                <label class="cf-check">
                  <input type="checkbox" [(ngModel)]="isIndexed" name="isIndexed" />
                  Search Optimized
                </label>
              }
              @if (!isSystemField && hasShowInLead) {
                <label class="cf-check">
                  <input type="checkbox" [(ngModel)]="showInLead" name="showInLead" />
                  Show in Create New Lead
                </label>
              }
              @if (!isSystemField && hasShowInProcessFlow) {
                <label class="cf-check">
                  <input type="checkbox" [(ngModel)]="showInProcessFlow" name="showInProcessFlow" />
                  Show in Process Flow
                </label>
              }
              <label class="cf-check">
                <input type="checkbox" [(ngModel)]="updateInTask" name="updateInTask" />
                Update in Task
              </label>
              <label class="cf-check">
                <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
                Active
              </label>
            </div>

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
                [label]="field ? 'Update' : 'Save'"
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
        max-width: 600px;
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
      .cf-opt-add {
        display: flex;
        gap: 8px;
      }
      .cf-opt-add input {
        flex: 1;
        padding: 8px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--surface-card, #ffffff);
        color: inherit;
        font-size: 0.88rem;
      }
      .cf-opt-list {
        max-height: 180px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 8px;
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 9px;
        background: var(--surface-subtle, #f8fafc);
      }
      .cf-opt-item {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .cf-opt-order {
        min-width: 22px;
        font-size: 0.82rem;
        color: var(--text-muted, #64748b);
      }
      .cf-opt-item input {
        flex: 1;
        padding: 6px 10px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 7px;
        background: var(--surface-card, #ffffff);
        color: inherit;
        font-size: 0.86rem;
      }
      .cf-opt-remove {
        padding: 5px 9px;
        color: #dc2626;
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

  selectedSectionItems: SingleDropdownOption[] = [];
  fieldLabel = '';
  fieldType: CustomFieldType | string = 'text';
  selectedFieldTypeItems: SingleDropdownOption[] = [];
  hasRequired = true;
  hasDuplicateCheck = true;
  hasSearchOptimized = true;
  hasShowInLead = true;
  hasShowInProcessFlow = true;
  hasMultiOptions = false;
  hasOneValue = false;
  showInProcessFlow = false;
  updateInTask = false;
  sortOrder: number | null = null;
  isRequired = false;
  isDuplicateCheck = false;
  isIndexed = false;
  showInLead = false;
  isActive = true;
  optionsList: { optionId?: number | null; optionLabel: string }[] = [];
  newOptionText = '';

  get isSystemField(): boolean {
    return Boolean(
      this.field &&
        ((this.field as any).isDeletable === 0 || (this.field as any).isDeletable === false)
    );
  }

  get isChoiceType(): boolean {
    return this.hasMultiOptions;
  }

  onSectionSelect(items: SingleDropdownOption[]): void {
    this.selectedSectionItems = items;
    this.sectionId = items[0]?.id ?? 0;
  }

  private syncSelectedSection(): void {
    const targetId = this.field?.sectionId ?? this.sectionId;
    if (!targetId) {
      this.selectedSectionItems = [];
      return;
    }
    this.selectedSectionItems = [{ id: targetId, label: String(targetId) }];
  }

  onFieldTypeSelect(items: SingleDropdownOption[]): void {
    this.selectedFieldTypeItems = items;
    const selected = items[0] as any;
    const raw = selected?.type_key ?? selected?.label ?? '';
    this.fieldType = String(raw).toLowerCase();

    if (selected && selected.has_required !== undefined) {
      this.hasRequired = Boolean(selected.has_required);
      this.hasDuplicateCheck = Boolean(selected.has_duplicate_check);
      this.hasSearchOptimized = Boolean(selected.has_search_optimized);
      this.hasShowInLead = Boolean(selected.has_show_in_lead);
      this.hasShowInProcessFlow = Boolean(
        selected.has_show_in_process_flow !== undefined ? selected.has_show_in_process_flow : true
      );
      this.hasMultiOptions = Boolean(selected.has_multi_options);
      this.hasOneValue = Boolean(selected.has_one_value);

      if (!this.hasRequired) this.isRequired = false;
      if (!this.hasDuplicateCheck) this.isDuplicateCheck = false;
      if (!this.hasSearchOptimized) this.isIndexed = false;
      if (!this.hasShowInLead) this.showInLead = false;
      if (!this.hasShowInProcessFlow) this.showInProcessFlow = false;
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['open'] && !changes['field'] && !changes['sectionId']) return;
    this.syncSelectedSection();

    this.newOptionText = '';
    if (this.field) {
      this.fieldLabel = this.field.fieldLabel;
      this.fieldType = this.field.fieldType;
      this.selectedFieldTypeItems = this.field.fieldType
        ? [{ id: 0, label: this.field.fieldType }]
        : [];
      this.sortOrder = this.field.sortOrder;
      this.isRequired = this.field.isRequired;
      this.isDuplicateCheck = this.field.isDuplicateCheck;
      this.isIndexed = this.field.isIndexed;
      this.showInLead = Boolean(this.field.showInLead);
      this.showInProcessFlow = Boolean((this.field as any).showInProcessFlow);
      this.updateInTask = Boolean((this.field as any).updateInTask);
      this.hasMultiOptions = Boolean((this.field as any).hasMultioption);
      this.hasOneValue = Boolean((this.field as any).hasOneValue);
      this.isActive = Boolean(this.field.isActive);
      this.optionsList = (this.field.options ?? []).map((o) => ({
        optionId: o.optionId ?? null,
        optionLabel: o.optionLabel,
      }));
    } else {
      this.fieldLabel = '';
      this.fieldType = 'text';
      this.selectedFieldTypeItems = [];
      this.sortOrder = null;
      this.isRequired = false;
      this.isDuplicateCheck = false;
      this.isIndexed = false;
      this.showInLead = false;
      this.showInProcessFlow = false;
      this.updateInTask = false;
      this.hasMultiOptions = false;
      this.hasOneValue = false;
      this.isActive = true;
      this.optionsList = [];
    }
  }

  addOption(): void {
    const val = this.newOptionText.trim();
    if (!val) return;
    this.optionsList.push({ optionId: null, optionLabel: val });
    this.newOptionText = '';
  }

  removeOption(index: number): void {
    this.optionsList.splice(index, 1);
  }

  onSubmit(): void {
    const label = this.fieldLabel.trim();
    if (!label || !this.sectionId) return;

    const generatedName = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

    const options = this.isChoiceType
      ? this.optionsList
          .map((o, idx) => ({
            optionId: o.optionId ?? null,
            optionLabel: o.optionLabel.trim(),
            sortOrder: idx + 1,
          }))
          .filter((o) => o.optionLabel !== '')
      : [];

    this.save.emit({
      fieldName: this.field ? this.field.fieldName : generatedName,
      fieldLabel: label,
      fieldType: this.fieldType,
      sectionId: this.sectionId,
      sortOrder: this.sortOrder === null ? 0 : Number(this.sortOrder) || 0,
      isRequired: this.isRequired,
      isDuplicateCheck: this.isDuplicateCheck,
      isIndexed: this.fieldType === 'textarea' ? false : this.isIndexed,
      showInLead: this.showInLead,
      showInProcessFlow: this.showInProcessFlow,
      updateInTask: this.updateInTask,
      hasMultioption: this.hasMultiOptions,
      hasOneValue: this.hasOneValue,
      isActive: this.isActive,
      options,
    } as SaveFieldPayload);
  }
}

