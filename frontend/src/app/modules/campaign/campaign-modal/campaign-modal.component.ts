import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Campaign, SaveCampaignPayload } from '../../../models/campaign.model';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';

@Component({
  selector: 'app-campaign-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent, ActionButtonComponent],
  template: `
    @if (open) {
      <div class="cmp-modal-backdrop" (click)="close.emit()">
        <div class="cmp-modal" (click)="$event.stopPropagation()">
          <div class="cmp-modal-head">
            <div class="cmp-head-left">
              <div class="cmp-head-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M19 4v16M5 10v4a2 2 0 0 0 2 2h2l5 3V5L9 8H7a2 2 0 0 0-2 2Z"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </div>
              <div>
                <h3>{{ campaign ? 'Edit Campaign' : 'Add Campaign' }}</h3>
               
              </div>
            </div>
            <button type="button" class="cmp-close-btn" (click)="close.emit()" aria-label="Close">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M12 4L4 12M4 4l8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
              </svg>
            </button>
          </div>

          <form class="cmp-modal-form" (ngSubmit)="onSubmit()">
            <div class="cmp-modal-body">
              <label class="cmp-field">
                <span>Campaign Name <em class="cmp-req">*</em></span>
                <input
                  type="text"
                  [(ngModel)]="campaignName"
                  name="campaignName"
                  placeholder="Enter campaign name"
                  maxlength="150"
                  required
                />
              </label>

              <div class="cmp-grid-3">
                <div class="cmp-field">
                  <span>Source</span>
                  <app-dropdown
                    type="source"
                    placeholder="Select Source"
                    [selectedItems]="selectedSource"
                    (selectionChange)="onSourceSelect($event)"
                  />
                </div>

                <div class="cmp-field">
                  <span>Lead Status</span>
                  <app-dropdown
                    type="lead_status"
                    placeholder="Default Status"
                    [selectedItems]="selectedStatus"
                    (selectionChange)="onStatusSelect($event)"
                  />
                </div>

                <div class="cmp-field">
                  <span>Priority</span>
                  <app-dropdown
                    type="priority"
                    placeholder="Select Priority"
                    [selectedItems]="selectedPriority"
                    (selectionChange)="onPrioritySelect($event)"
                  />
                </div>
              </div>

              <div class="cmp-field">
                <div class="cmp-label-row">
                  <span>Enquiry For (Optional)</span>
                  @if (enquiryForId) {
                    <button type="button" class="cmp-clear-link" (click)="clearEnquiryFor()">
                      Clear
                    </button>
                  }
                </div>
                <app-dropdown
                  type="enquiry_for"
                  placeholder="Select Enquiry For (Optional)"
                  [selectedItems]="selectedEnquiryFor"
                  (selectionChange)="onEnquiryForSelect($event)"
                />
              </div>

              <div class="cmp-grid-2">
                <div class="cmp-field">
                  <span>Company</span>
                  <app-dropdown
                    type="company"
                    placeholder="Select Company"
                    [selectedItems]="selectedCompany"
                    (selectionChange)="onCompanySelect($event)"
                  />
                </div>

                <div class="cmp-field">
                  <span>Branch</span>
                  <app-dropdown
                    type="branch"
                    [parentId]="companyId"
                    placeholder="Select Branch"
                    [selectedItems]="selectedBranch"
                    (selectionChange)="onBranchSelect($event)"
                  />
                </div>
              </div>

              <div class="cmp-grid-2">
                <div class="cmp-field">
                  <span>Department</span>
                  <app-dropdown
                    type="department"
                    [parentId]="branchId"
                    [disabled]="!branchId"
                    [placeholder]="branchId ? 'Select Department' : 'Select Branch first'"
                    [selectedItems]="selectedDepartment"
                    (selectionChange)="onDepartmentSelect($event)"
                  />
                </div>

                <div class="cmp-field">
                  <div class="cmp-label-row">
                    <span>Assigned User (Optional)</span>
                    @if (userId) {
                      <button type="button" class="cmp-clear-link" (click)="clearUser()">
                        Clear
                      </button>
                    }
                  </div>
                  <app-dropdown
                    type="user"
                    [parentId]="departmentId"
                    [disabled]="!departmentId"
                    [placeholder]="departmentId ? 'Round Robin (Auto)' : 'Select Department first'"
                    [selectedItems]="selectedUser"
                    (selectionChange)="onUserSelect($event)"
                  />
                </div>
              </div>

              <p class="cmp-hint">
                <svg class="cmp-hint-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" />
                  <path d="M12 10v6M12 7.5h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
                </svg>
                <span>
                  @if (userId) {
                    Leads from this campaign will be assigned to <strong>{{ userName }}</strong>.
                  } @else {
                    No user selected — leads will be distributed automatically via Round Robin.
                  }
                </span>
              </p>

              <label class="cmp-toggle-row" [class.is-active]="isActive">
                <span class="cmp-toggle-text">
                  <span class="cmp-toggle-title-row">
                    <span class="cmp-toggle-title">Campaign Status</span>
                    <span class="cmp-status-pill" [class.active]="isActive">
                      {{ isActive ? 'Active' : 'Inactive' }}
                    </span>
                  </span>
                  <span class="cmp-toggle-desc">Enable lead capture for this campaign</span>
                </span>
                <span class="cmp-switch">
                  <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
                  <span class="cmp-slider"></span>
                </span>
              </label>
            </div>

            <div class="cmp-modal-actions">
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
                [label]="campaign ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      @keyframes cmpFadeIn {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }
      @keyframes cmpPopIn {
        0% {
          opacity: 0;
          transform: scale(0.92) translateY(12px);
        }
        100% {
          opacity: 1;
          transform: scale(1) translateY(0);
        }
      }
      .cmp-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.5);
        backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
        animation: cmpFadeIn 0.32s ease-out forwards;
      }
      .cmp-modal {
        width: 94vw;
        max-width: 1200px;
        min-height: 82vh;
        max-height: 92vh;
        display: flex;
        flex-direction: column;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-top: 3px solid #4f46e5;
        border-radius: 18px;
        overflow: hidden;
        box-shadow:
          0 25px 50px -12px rgba(15, 23, 42, 0.25),
          0 0 0 1px rgba(79, 70, 229, 0.06);
        animation: cmpPopIn 0.42s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        transform-origin: center center;
      }
      .cmp-modal-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 20px 24px 18px;
        border-bottom: 1px solid var(--border-subtle, #e2e8f0);
        background: linear-gradient(135deg, rgba(37, 99, 235, 0.05) 0%, rgba(99, 102, 241, 0.04) 100%);
      }
      .cmp-head-left {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .cmp-head-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border-radius: 11px;
        background: linear-gradient(135deg, #2563eb 0%, #6366f1 100%);
        color: #ffffff;
        box-shadow: 0 6px 14px -3px rgba(79, 70, 229, 0.4);
        flex-shrink: 0;
      }
      .cmp-modal-head h3 {
        margin: 0;
        font-size: 1.05rem;
        font-weight: 600;
        letter-spacing: -0.01em;
      }
      .cmp-modal-subtitle {
        margin: 3px 0 0;
        font-size: 0.78rem;
        color: var(--text-muted, #64748b);
      }
      .cmp-close-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--text-muted, #64748b);
        cursor: pointer;
        transition: background-color 0.15s ease, color 0.15s ease;
      }
      .cmp-close-btn:hover {
        background: var(--surface-subtle, #f1f5f9);
        color: inherit;
      }
      .cmp-modal-form {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-height: 0;
      }
      .cmp-modal-body {
        display: flex;
        flex-direction: column;
        flex: 1;
        overflow-y: auto;
        gap: 20px;
        padding: 26px 32px;
      }
      .cmp-grid-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 18px;
      }
      .cmp-grid-3 {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 18px;
      }
      @media (max-width: 820px) {
        .cmp-modal {
          width: 100%;
          min-height: auto;
        }
        .cmp-grid-2,
        .cmp-grid-3 {
          grid-template-columns: 1fr;
        }
      }
      .cmp-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.8rem;
        font-weight: 500;
        color: var(--text-muted, #475569);
      }
      .cmp-req {
        font-style: normal;
        color: #ef4444;
      }
      .cmp-field input {
        padding: 9px 12px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 8px;
        background: var(--surface-card, #ffffff);
        color: inherit;
        font-size: 0.88rem;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }
      .cmp-field input:focus {
        outline: none;
        border-color: var(--accent, #2563eb);
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
      }
      .cmp-label-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .cmp-clear-link {
        border: none;
        background: transparent;
        padding: 0;
        font-size: 0.76rem;
        font-weight: 500;
        color: var(--accent, #2563eb);
        cursor: pointer;
      }
      .cmp-clear-link:hover {
        text-decoration: underline;
      }
      .cmp-hint {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        margin: 0;
        padding: 10px 12px;
        border-radius: 9px;
        background: rgba(79, 70, 229, 0.05);
        border: 1px solid rgba(79, 70, 229, 0.14);
        font-size: 0.76rem;
        color: var(--text-muted, #475569);
        line-height: 1.45;
      }
      .cmp-hint-icon {
        color: #4f46e5;
        flex-shrink: 0;
        margin-top: 1px;
      }
      .cmp-toggle-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 11px 14px;
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 10px;
        cursor: pointer;
        transition: border-color 0.18s ease, background-color 0.18s ease;
      }
      .cmp-toggle-row.is-active {
        border-color: rgba(79, 70, 229, 0.28);
        background: rgba(79, 70, 229, 0.03);
      }
      .cmp-toggle-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .cmp-toggle-title-row {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .cmp-toggle-title {
        font-size: 0.84rem;
        font-weight: 500;
      }
      .cmp-status-pill {
        font-size: 0.68rem;
        font-weight: 600;
        padding: 2px 7px;
        border-radius: 999px;
        background: var(--color-surface-muted, #f1f5f9);
        color: var(--color-text-muted, #64748b);
        letter-spacing: 0.01em;
      }
      .cmp-status-pill.active {
        background: rgba(16, 185, 129, 0.12);
        color: #059669;
      }
      .cmp-toggle-desc {
        font-size: 0.75rem;
        color: var(--text-muted, #64748b);
      }
      .cmp-switch {
        position: relative;
        display: inline-flex;
        width: 36px;
        height: 20px;
        flex-shrink: 0;
      }
      .cmp-switch input {
        opacity: 0;
        width: 0;
        height: 0;
      }
      .cmp-slider {
        position: absolute;
        inset: 0;
        background: #cbd5e1;
        border-radius: 999px;
        transition: background-color 0.18s ease;
      }
      .cmp-slider::before {
        content: '';
        position: absolute;
        width: 16px;
        height: 16px;
        left: 2px;
        top: 2px;
        background: #ffffff;
        border-radius: 50%;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.2);
        transition: transform 0.18s ease;
      }
      .cmp-switch input:checked + .cmp-slider {
        background: var(--accent, #2563eb);
      }
      .cmp-switch input:checked + .cmp-slider::before {
        transform: translateX(16px);
      }
      .cmp-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        padding: 14px 24px;
        border-top: 1px solid var(--border-subtle, #e2e8f0);
        background: var(--surface-subtle, #f8fafc);
      }
      @media (max-width: 600px) {
        .cmp-grid-2 {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class CampaignModalComponent implements OnChanges {
  @Input() open = false;
  @Input() saving = false;
  @Input() campaign: Campaign | null = null;

  @Output() readonly close = new EventEmitter<void>();
  @Output() readonly save = new EventEmitter<SaveCampaignPayload>();

  campaignName = '';
  sourceId: number | null = null;
  sourceName = '';
  statusId: number | null = null;
  statusName = '';
  priorityId: number | null = null;
  priorityName = '';
  enquiryForId: number | null = null;
  enquiryForName = '';
  companyId: number | null = null;
  companyName = '';
  branchId: number | null = null;
  branchName = '';
  departmentId: number | null = null;
  departmentName = '';
  userId: number | null = null;
  userName = '';
  isActive = true;

  selectedSource: SingleDropdownOption[] = [];
  selectedStatus: SingleDropdownOption[] = [];
  selectedPriority: SingleDropdownOption[] = [];
  selectedEnquiryFor: SingleDropdownOption[] = [];
  selectedCompany: SingleDropdownOption[] = [];
  selectedBranch: SingleDropdownOption[] = [];
  selectedDepartment: SingleDropdownOption[] = [];
  selectedUser: SingleDropdownOption[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['open'] && !changes['campaign']) return;

    if (this.campaign) {
      this.campaignName = this.campaign.campaignName;
      this.sourceId = this.campaign.sourceId;
      this.sourceName = this.campaign.sourceName;
      this.statusId = this.campaign.statusId ?? null;
      this.statusName = this.campaign.statusName || '';
      this.priorityId = this.campaign.priorityId ?? null;
      this.priorityName = this.campaign.priorityName || '';
      this.enquiryForId = this.campaign.enquiryForId ?? null;
      this.enquiryForName = this.campaign.enquiryForName || '';
      this.companyId = this.campaign.companyId ?? null;
      this.companyName = this.campaign.companyName || '';
      this.branchId = this.campaign.branchId;
      this.branchName = this.campaign.branchName;
      this.departmentId = this.campaign.departmentId;
      this.departmentName = this.campaign.departmentName;
      this.userId = this.campaign.userId;
      this.userName = this.campaign.userName;
      this.isActive = this.campaign.isActive;

      this.selectedSource = this.toSelected(this.sourceId, this.sourceName);
      this.selectedStatus = this.toSelected(this.statusId, this.statusName);
      this.selectedPriority = this.toSelected(this.priorityId, this.priorityName);
      this.selectedEnquiryFor = this.toSelected(this.enquiryForId, this.enquiryForName);
      this.selectedCompany = this.toSelected(this.companyId, this.companyName);
      this.selectedBranch = this.toSelected(this.branchId, this.branchName);
      this.selectedDepartment = this.toSelected(this.departmentId, this.departmentName);
      this.selectedUser = this.toSelected(this.userId, this.userName);
    } else {
      this.campaignName = '';
      this.sourceId = null;
      this.sourceName = '';
      this.statusId = null;
      this.statusName = '';
      this.priorityId = null;
      this.priorityName = '';
      this.enquiryForId = null;
      this.enquiryForName = '';
      this.companyId = null;
      this.companyName = '';
      this.branchId = null;
      this.branchName = '';
      this.departmentId = null;
      this.departmentName = '';
      this.userId = null;
      this.userName = '';
      this.isActive = true;

      this.selectedSource = [];
      this.selectedStatus = [];
      this.selectedPriority = [];
      this.selectedEnquiryFor = [];
      this.selectedCompany = [];
      this.selectedBranch = [];
      this.selectedDepartment = [];
      this.selectedUser = [];
    }
  }

  private toSelected(id: number | null, label: string): SingleDropdownOption[] {
    return id && label ? [{ id, label }] : [];
  }

  onSourceSelect(items: SingleDropdownOption[]): void {
    const first = items[0] || null;
    this.sourceId = first ? first.id : null;
    this.sourceName = first ? first.label : '';
    this.selectedSource = items;
  }

  onStatusSelect(items: SingleDropdownOption[]): void {
    const first = items[0] || null;
    this.statusId = first ? first.id : null;
    this.statusName = first ? first.label : '';
    this.selectedStatus = items;
  }

  onPrioritySelect(items: SingleDropdownOption[]): void {
    const first = items[0] || null;
    this.priorityId = first ? first.id : null;
    this.priorityName = first ? first.label : '';
    this.selectedPriority = items;
  }

  onEnquiryForSelect(items: SingleDropdownOption[]): void {
    const first = items[0] || null;
    this.enquiryForId = first ? first.id : null;
    this.enquiryForName = first ? first.label : '';
    this.selectedEnquiryFor = items;
  }

  clearEnquiryFor(): void {
    this.enquiryForId = null;
    this.enquiryForName = '';
    this.selectedEnquiryFor = [];
  }

  onCompanySelect(items: SingleDropdownOption[]): void {
    const first = items[0] || null;
    this.companyId = first ? first.id : null;
    this.companyName = first ? first.label : '';
    this.selectedCompany = items;

    this.branchId = null;
    this.branchName = '';
    this.selectedBranch = [];
    this.departmentId = null;
    this.departmentName = '';
    this.selectedDepartment = [];
    this.clearUser();
  }

  onBranchSelect(items: SingleDropdownOption[]): void {
    const first = items[0] || null;
    this.branchId = first ? first.id : null;
    this.branchName = first ? first.label : '';
    this.selectedBranch = items;

    this.departmentId = null;
    this.departmentName = '';
    this.selectedDepartment = [];
    this.clearUser();
  }

  onDepartmentSelect(items: SingleDropdownOption[]): void {
    const first = items[0] || null;
    this.departmentId = first ? first.id : null;
    this.departmentName = first ? first.label : '';
    this.selectedDepartment = items;
    this.clearUser();
  }

  onUserSelect(items: SingleDropdownOption[]): void {
    const first = items[0] || null;
    this.userId = first ? first.id : null;
    this.userName = first ? first.label : '';
    this.selectedUser = items;
  }

  clearUser(): void {
    this.userId = null;
    this.userName = '';
    this.selectedUser = [];
  }

  onSubmit(): void {
    const name = this.campaignName.trim();
    if (!name) return;

    this.save.emit({
      campaignName: name,
      sourceId: this.sourceId,
      sourceName: this.sourceName || null,
      statusId: this.statusId,
      statusName: this.statusName || null,
      priorityId: this.priorityId,
      priorityName: this.priorityName || null,
      enquiryForId: this.enquiryForId,
      enquiryForName: this.enquiryForName || null,
      companyId: this.companyId,
      companyName: this.companyName || null,
      branchId: this.branchId,
      branchName: this.branchName || null,
      departmentId: this.departmentId,
      departmentName: this.departmentName || null,
      userId: this.userId,
      userName: this.userId ? this.userName : null,
      isActive: this.isActive,
    });
  }
}
