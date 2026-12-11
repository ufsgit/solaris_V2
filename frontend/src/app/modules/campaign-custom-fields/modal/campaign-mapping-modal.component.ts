import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Campaign } from '../../../models/campaign.model';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';

@Component({
  selector: 'app-campaign-mapping-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent, ActionButtonComponent],
  template: `
    @if (open) {
      <div class="ccf-modal-backdrop" (click)="close.emit()">
        <div class="ccf-modal" (click)="$event.stopPropagation()">
          <div class="ccf-modal-head">
            <h3>Assign Custom Field</h3>
            <button type="button" class="ccf-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="ccf-modal-body" (ngSubmit)="onSubmit()">
            <label class="ccf-field">
              <span>Campaign</span>
              <app-dropdown
                [staticOptions]="campaignOptions"
                placeholder="-- Select Campaign --"
                [selectedItems]="selectedCampaignItems"
                (selectionChange)="onCampaignChange($event)"
              />
            </label>

            <label class="ccf-field">
              <span>Custom Field</span>
              <app-dropdown
                [staticOptions]="fieldOptions"
                placeholder="-- Select Custom Field --"
                [selectedItems]="selectedFieldItems"
                (selectionChange)="onFieldChange($event)"
              />
            </label>

            <div class="ccf-modal-actions">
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
                [disabled]="saving || !selectedCampaignId || !selectedFieldId"
                label="Assign"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .ccf-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .ccf-modal {
        width: 100%;
        max-width: 480px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .ccf-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .ccf-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .ccf-close-btn {
        border: none;
        background: transparent;
        font-size: 1rem;
        cursor: pointer;
        padding: 4px 8px;
      }
      .ccf-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .ccf-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.86rem;
        font-weight: 500;
      }
      .ccf-field select {
        padding: 9px 12px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--surface-card, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .ccf-modal-actions {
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
export class CampaignMappingModalComponent implements OnChanges {
  @Input() open = false;
  @Input() saving = false;
  @Input() allCampaigns: Campaign[] = [];
  @Input() allFields: any[] = [];

  @Output() readonly close = new EventEmitter<void>();
  @Output() readonly save = new EventEmitter<{
    campaignId: number;
    campaignName: string;
    fieldId: number;
  }>();

  selectedCampaignId: number | null = null;
  selectedFieldId: number | null = null;

  get campaignOptions(): SingleDropdownOption[] {
    return this.allCampaigns.map((c) => ({ id: c.campaignId, label: c.campaignName }));
  }

  get fieldOptions(): SingleDropdownOption[] {
    return this.allFields.map((f) => ({
      id: f.fieldId,
      label: `${f.fieldLabel} (${f.fieldName})`,
    }));
  }

  get selectedCampaignItems(): SingleDropdownOption[] {
    return this.selectedCampaignId
      ? this.campaignOptions.filter((o) => o.id === this.selectedCampaignId)
      : [];
  }

  get selectedFieldItems(): SingleDropdownOption[] {
    return this.selectedFieldId
      ? this.fieldOptions.filter((o) => o.id === this.selectedFieldId)
      : [];
  }

  onCampaignChange(items: SingleDropdownOption[]): void {
    this.selectedCampaignId = items.length ? Number(items[0].id) : null;
  }

  onFieldChange(items: SingleDropdownOption[]): void {
    this.selectedFieldId = items.length ? Number(items[0].id) : null;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open) {
      this.selectedCampaignId = null;
      this.selectedFieldId = null;
    }
  }

  onSubmit(): void {
    if (!this.selectedCampaignId || !this.selectedFieldId) return;
    const campaign = this.allCampaigns.find((c) => c.campaignId === this.selectedCampaignId);
    if (!campaign) return;

    this.save.emit({
      campaignId: campaign.campaignId,
      campaignName: campaign.campaignName,
      fieldId: this.selectedFieldId,
    });
  }
}
