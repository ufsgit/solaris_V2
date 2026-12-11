import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Campaign, SaveCampaignPayload } from '../../../models/campaign.model';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

@Component({
  selector: 'app-campaign-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent],
  template: `
    @if (open) {
      <div class="cmp-modal-backdrop" (click)="close.emit()">
        <div class="cmp-modal" (click)="$event.stopPropagation()">
          <div class="cmp-modal-head">
            <h3>{{ campaign ? 'Edit Campaign' : 'Add Campaign' }}</h3>
            <button type="button" class="cmp-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="cmp-modal-body" (ngSubmit)="onSubmit()">
            <label class="cmp-field">
              <span>Campaign Name *</span>
              <input
                type="text"
                [(ngModel)]="campaignName"
                name="campaignName"
                placeholder="Enter campaign name"
                maxlength="150"
                required
              />
            </label>

            <div class="cmp-grid-2">
              <div class="cmp-field">
                <span>Enquiry For</span>
                <app-dropdown
                  type="enquiry_for"
                  placeholder="Select Enquiry For"
                  [selectedItems]="selectedEnquiryFor"
                  (selectionChange)="onEnquiryForSelect($event)"
                />
              </div>

              <div class="cmp-field">
                <span>Company</span>
                <app-dropdown
                  type="company"
                  placeholder="Select Company"
                  [selectedItems]="selectedCompany"
                  (selectionChange)="onCompanySelect($event)"
                />
              </div>
            </div>

            <div class="cmp-grid-2">
              <div class="cmp-field">
                <span>Branch</span>
                <app-dropdown
                  type="branch"
                  [parentId]="companyId"
                  [disabled]="!companyId"
                  [placeholder]="companyId ? 'Select Branch' : 'Select Company first'"
                  [selectedItems]="selectedBranch"
                  (selectionChange)="onBranchSelect($event)"
                />
              </div>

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
            </div>

            <div class="cmp-field">
              <div class="cmp-label-row">
                <span>Assigned User (Optional)</span>
                @if (userId) {
                  <button type="button" class="cmp-clear-link" (click)="clearUser()">
                    Clear (Use Round Robin)
                  </button>
                }
              </div>
              <app-dropdown
                type="user"
                [parentId]="departmentId"
                [disabled]="!departmentId"
                [placeholder]="departmentId ? 'Unassigned — Round Robin (Auto)' : 'Select Department first'"
                [selectedItems]="selectedUser"
                (selectionChange)="onUserSelect($event)"
              />
              <small class="cmp-hint">
                @if (userId) {
                  Leads from this campaign will be assigned to {{ userName }}.
                } @else {
                  No user selected — leads will be distributed automatically via Round Robin.
                }
              </small>
            </div>

            <label class="cmp-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="cmp-modal-actions">
              <button type="button" (click)="close.emit()">Cancel</button>
              <button type="submit" class="btn-primary" [disabled]="saving">
                {{ campaign ? 'Update' : 'Save' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .cmp-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .cmp-modal {
        width: 100%;
        max-width: 560px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.25);
      }
      .cmp-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .cmp-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .cmp-close-btn {
        border: none;
        background: transparent;
        font-size: 1rem;
        cursor: pointer;
        padding: 4px 8px;
      }
      .cmp-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .cmp-grid-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .cmp-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.86rem;
        font-weight: 500;
      }
      .cmp-field input {
        padding: 9px 12px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--surface-card, #ffffff);
        color: inherit;
        font-size: 0.9rem;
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
        font-size: 0.78rem;
        color: var(--accent, #2563eb);
        cursor: pointer;
      }
      .cmp-hint {
        font-size: 0.76rem;
        color: var(--text-muted, #64748b);
        font-weight: 400;
      }
      .cmp-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.88rem;
      }
      .cmp-modal-actions {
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

  selectedEnquiryFor: SingleDropdownOption[] = [];
  selectedCompany: SingleDropdownOption[] = [];
  selectedBranch: SingleDropdownOption[] = [];
  selectedDepartment: SingleDropdownOption[] = [];
  selectedUser: SingleDropdownOption[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['open'] && !changes['campaign']) return;

    if (this.campaign) {
      this.campaignName = this.campaign.campaignName;
      this.enquiryForId = this.campaign.enquiryForId;
      this.enquiryForName = this.campaign.enquiryForName;
      this.companyId = this.campaign.companyId;
      this.companyName = this.campaign.companyName;
      this.branchId = this.campaign.branchId;
      this.branchName = this.campaign.branchName;
      this.departmentId = this.campaign.departmentId;
      this.departmentName = this.campaign.departmentName;
      this.userId = this.campaign.userId;
      this.userName = this.campaign.userName;
      this.isActive = this.campaign.isActive;

      this.selectedEnquiryFor = this.toSelected(this.enquiryForId, this.enquiryForName);
      this.selectedCompany = this.toSelected(this.companyId, this.companyName);
      this.selectedBranch = this.toSelected(this.branchId, this.branchName);
      this.selectedDepartment = this.toSelected(this.departmentId, this.departmentName);
      this.selectedUser = this.toSelected(this.userId, this.userName);
    } else {
      this.campaignName = '';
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

  onEnquiryForSelect(items: SingleDropdownOption[]): void {
    const first = items[0] || null;
    this.enquiryForId = first ? first.id : null;
    this.enquiryForName = first ? first.label : '';
    this.selectedEnquiryFor = items;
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
