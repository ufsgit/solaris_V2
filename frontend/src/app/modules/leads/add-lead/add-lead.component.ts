import { CommonModule } from '@angular/common';
import { ApiService } from '../../../services/api.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import { DropdownComponent } from '../../../shared/components/dropdown/dropdown.component';
import {
  DropdownOption,
  DropdownSelectComponent,
} from '../../../shared/components/dropdown-select/dropdown-select.component';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, finalize, switchMap } from 'rxjs';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import { AlertService } from '../../../services/alert.service';
import { LeadPriority, LeadStatus } from '../lead.model';
import { LeadService } from '../lead.service';

@Component({
  selector: 'app-add-lead',
  standalone: true,
  imports: [CommonModule, FormsModule, AppNavbarComponent, DropdownComponent, ActionButtonComponent],
  template: `
    <app-navbar activeId="leads" />
    <div class="lead-editor-page">
      <header class="top-bar">
        <div class="identity-group">
          <div class="lead-badge-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <circle cx="9" cy="10" r="2" />
              <path d="M15 9h3" />
              <path d="M15 13h3" />
              <path d="M6 16c1-2 5-2 6 0" />
            </svg>
          </div>
          <h1>{{ isEditMode() ? 'Edit Lead' : 'Add New Lead' }}</h1>
        </div>

        <button
          type="button"
          class="close-btn"
          [disabled]="saving()"
          (click)="onCancel()"
          aria-label="Close and return to Lead List"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </header>

      <form (ngSubmit)="onSubmit()" novalidate class="lead-form">
        <div class="sections-wrap">
          <!-- 1. Enquiry For -->
          <section class="section-card">
            <div
              class="section-banner"
              style="cursor: pointer;"
              (click)="enquirySectionOpen.set(!enquirySectionOpen())"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 15h-2v-2h2Zm0-4h-2V7h2Z" />
              </svg>
              <h2>Enquiry For</h2>
              <span style="margin-left: auto;">{{ enquirySectionOpen() ? '▾' : '▸' }}</span>
            </div>

            @if (enquirySectionOpen()) {
              <div class="fields-grid">
                <div class="field-item" style="grid-column: 1 / -1;">
                  <label>ENQUIRY FOR <span class="req">*</span></label>
                  <app-dropdown
                    type="enquiry_for"
                    placeholder="-- Select Enquiry For --"
                    [selectedItems]="selectedEnquiryItems"
                    (selectionChange)="onEnquirySelectionChange($event)"
                  />
                </div>
              </div>
            }
          </section>

          <!-- 2. Dynamic Sections from custom_fields -->

          @if (customFieldSections().length > 0) {
            @for (sec of customFieldSections(); track sec.sectionId) {
              <section class="section-card">
                <div
                  class="section-banner"
                  style="cursor: pointer;"
                  (click)="toggleSection(sec.sectionId)"
                >
                  <h2>{{ sec.sectionName }}</h2>
                  <span style="margin-left: auto;">{{ isSectionOpen(sec.sectionId) ? '▾' : '▸' }}</span>
                </div>

                @if (isSectionOpen(sec.sectionId)) {
                  <div class="fields-grid">
                    @for (cf of sec.fields; track cf.fieldId) {
                      <div class="field-item" [class.full-span]="cf.fieldName === 'address'">
                        <label>
                          {{ cf.fieldLabel }}
                          @if (cf.isRequired) { <span class="req">*</span> }
                          @if (cf.isDuplicateCheck) { <span style="color: #2563eb; font-weight: 700;">*</span> }
                        </label>
                        @if (cf.fieldName === 'country_code') {
                          <app-dropdown
                            type="country_code"
                            placeholder="+91"
                            [selectedItems]="selectedCountryCode"
                            (selectionChange)="onCountryCodeSelect($event)"
                          />
                        } @else if (cf.fieldName === 'source_name') {
                          <app-dropdown
                            type="source"
                            placeholder="-- Select Source --"
                            [selectedItems]="selectedSource"
                            (selectionChange)="onSourceSelect($event)"
                          />
                        } @else if (cf.fieldName === 'priority_name') {
                          <app-dropdown
                            type="priority"
                            placeholder="-- Select Priority --"
                            [selectedItems]="selectedPriority"
                            (selectionChange)="onPrioritySelect($event)"
                          />
                        } @else if (cf.fieldName === 'phone') {
                          <input
                            type="tel"
                            maxlength="10"
                            inputmode="numeric"
                            pattern="[0-9]*"
                            [name]="'cf_' + cf.fieldName"
                            [class.has-error]="submitted() && !phone.trim()"
                            placeholder="Enter 10-digit phone number"
                            [(ngModel)]="phone"
                            (input)="onPhoneInput($event)"
                          />
                        } @else if (cf.fieldName === 'lead_name') {
                          <input
                            type="text"
                            [name]="'cf_' + cf.fieldName"
                            [class.has-error]="submitted() && !leadName.trim()"
                            placeholder="Enter lead name"
                            [(ngModel)]="leadName"
                          />
                        } @else if (cf.fieldName === 'email') {
                          <input
                            type="email"
                            [name]="'cf_' + cf.fieldName"
                            placeholder="email@example.com"
                            [(ngModel)]="email"
                          />
                        } @else if (cf.fieldName === 'address') {
                          <textarea
                            [name]="'cf_' + cf.fieldName"
                            rows="3"
                            placeholder="Enter address..."
                            [(ngModel)]="address"
                          ></textarea>
                        } @else {
                          @switch (cf.fieldType) {
                                @case ('textarea') {
                                  <textarea
                                    [name]="'cf_' + cf.fieldName"
                                    [(ngModel)]="customFieldValues[cf.fieldName]"
                                    rows="2"
                                  ></textarea>
                                }
                                @case ('number') {
                                  <input
                                    type="number"
                                    [name]="'cf_' + cf.fieldName"
                                    [(ngModel)]="customFieldValues[cf.fieldName]"
                                  />
                                }
                                @case ('date') {
                                  <input
                                    type="date"
                                    [name]="'cf_' + cf.fieldName"
                                    [(ngModel)]="customFieldValues[cf.fieldName]"
                                  />
                                }
                                @case ('dropdown') {
                                  <app-dropdown
                                    [staticOptions]="getCustomFieldStaticOptions(cf)"
                                    placeholder="-- Select --"
                                    [clearable]="!cf.isRequired"
                                    [selectedItems]="getCustomFieldDropdownSelection(cf)"
                                    (selectionChange)="onCustomFieldDropdownSelect(cf, $event)"
                                  />
                                }
                                @case ('multiselect') {
                                  <div style="display: flex; flex-wrap: wrap; gap: 12px; padding-top: 6px;">
                                    @for (opt of cf.options; track opt.optionId) {
                                      <label style="display: inline-flex; align-items: center; gap: 6px; font-weight: 400;">
                                        <input
                                          type="checkbox"
                                          [checked]="isMultiOptionSelected(cf.fieldName, opt.optionLabel)"
                                          (change)="toggleMultiOption(cf.fieldName, opt.optionLabel)"
                                        />
                                        {{ opt.optionLabel }}
                                      </label>
                                    }
                                  </div>
                                }
                                @case ('checkbox') {
                                  <div style="display: flex; flex-wrap: wrap; gap: 12px; padding-top: 6px;">
                                    @for (opt of cf.options; track opt.optionId) {
                                      <label style="display: inline-flex; align-items: center; gap: 6px; font-weight: 400;">
                                        <input
                                          type="checkbox"
                                          [checked]="isMultiOptionSelected(cf.fieldName, opt.optionLabel)"
                                          (change)="toggleMultiOption(cf.fieldName, opt.optionLabel)"
                                        />
                                        {{ opt.optionLabel }}
                                      </label>
                                    }
                                  </div>
                                }
                                @case ('radio') {
                                  <div style="display: flex; flex-wrap: wrap; gap: 12px; padding-top: 6px;">
                                    @for (opt of cf.options; track opt.optionId) {
                                      <label style="display: inline-flex; align-items: center; gap: 6px; font-weight: 400;">
                                        <input
                                          type="radio"
                                          [name]="'cf_' + cf.fieldName"
                                          [value]="opt.optionLabel"
                                          [(ngModel)]="customFieldValues[cf.fieldName]"
                                        />
                                        {{ opt.optionLabel }}
                                      </label>
                                    }
                                  </div>
                                }
                                @default {
                                  <input
                                    type="text"
                                    [name]="'cf_' + cf.fieldName"
                                    [(ngModel)]="customFieldValues[cf.fieldName]"
                                  />
                                }
                              }
                        }
                      </div>
                    }
                  </div>
                }
              </section>
            }
          }

          @if (!isEditMode()) {
          <section class="section-card">
            <div
              class="section-banner"
              style="cursor: pointer;"
              (click)="statusAssignmentOpen.set(!statusAssignmentOpen())"
            >
              <h2>Status &amp; Assignment</h2>
              <span style="margin-left: auto;">{{ statusAssignmentOpen() ? '▾' : '▸' }}</span>
            </div>

            @if (statusAssignmentOpen()) {
              <div class="fields-grid">
                <div class="field-item">
                  <label>STATUS *</label>
                  <app-dropdown
                    type="lead_status"
                    placeholder="-- Select Status --"
                    [selectedItems]="selectedStatus"
                    [openUp]="true"
                    (selectionChange)="onStatusSelect($event)"
                  />
                </div>

                @if (statusName) {
                  @if (statusTransferType() === 3 || statusTransferType() === 4) {
                    <div class="field-item">
                      <label>COMPANY *</label>
                      @if (statusTransferType() === 3 && lockedTransferId()) {
                        <input type="text" [value]="companyName" readonly />
                      } @else {
                        <app-dropdown
                          type="company"
                          placeholder="-- Select Company --"
                          [selectedItems]="selectedCompany"
                          (selectionChange)="onCompanySelect($event)"
                        />
                      }
                    </div>
                  }

                  @if (statusTransferType() === 2 || statusTransferType() === 3 || statusTransferType() === 4) {
                    <div class="field-item">
                      <label>BRANCH *</label>
                      @if (statusTransferType() === 2 && lockedTransferId()) {
                        <input type="text" [value]="branchName" readonly />
                      } @else {
                        <app-dropdown
                          type="branch"
                          [parentId]="selectedCompany.length ? selectedCompany[0].id : null"
                          [disabled]="selectedCompany.length === 0"
                          placeholder="-- Select Branch --"
                          [selectedItems]="selectedBranch"
                          (selectionChange)="onBranchSelect($event)"
                        />
                      }
                    </div>
                  }

                  @if (statusTransferType() >= 1) {
                    <div class="field-item">
                      <label>DEPARTMENT *</label>
                      @if (statusTransferType() === 1 && lockedTransferId()) {
                        <input type="text" [value]="departmentName" readonly />
                      } @else {
                        <app-dropdown
                          type="department"
                          [parentId]="selectedBranch.length ? selectedBranch[0].id : null"
                          [disabled]="selectedBranch.length === 0"
                          placeholder="-- Select Department --"
                          [selectedItems]="selectedDepartment"
                          (selectionChange)="onDepartmentSelect($event)"
                        />
                      }
                    </div>

                    <div class="field-item">
                      <label>EMPLOYEE *</label>
                      <app-dropdown
                        type="user"
                        [parentId]="selectedDepartment.length ? selectedDepartment[0].id : null"
                        [disabled]="selectedDepartment.length === 0"
                        placeholder="-- Select Employee --"
                        [selectedItems]="selectedEmployee"
                        (selectionChange)="onEmployeeSelect($event)"
                      />
                    </div>
                  }

                  @if (statusIsFollow()) {
                    <div class="field-item">
                      <label for="follow_up_date">FOLLOW UP DATE</label>
                      <input
                        id="follow_up_date"
                        name="follow_up_date"
                        type="date"
                        [min]="minFollowUpDate"
                        [(ngModel)]="followUpDate"
                      />
                    </div>
                  }

                  @if (statusIsRemark()) {
                    <div class="field-item full-span">
                      <label for="loss_reason">REMARK / NOTE</label>
                      <textarea
                        id="loss_reason"
                        name="loss_reason"
                        rows="3"
                        placeholder="Enter remark or note..."
                        [(ngModel)]="lossReason"
                      ></textarea>
                    </div>
                  }
                }
              </div>
            }
          </section>
          }
        </div>

        <footer class="bottom-bar">
          <app-action-button
            label="Cancel"
            variant="secondary"
            [fullWidth]="false"
            [disabled]="saving()"
            (pressed)="onCancel()"
          ></app-action-button>

          <app-action-button
            type="submit"
            [label]="isEditMode() ? 'Update Lead' : 'Save Lead'"
            loadingText="Saving..."
            [loading]="saving()"
            variant="primary"
            [fullWidth]="false"
            [disabled]="saving() || loadingLead()"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </app-action-button>
        </footer>
      </form>
    </div>
  `,
  styles: [
    `
      .lead-editor-page {
        min-height: 100vh;
        background: #f8fafc;
        color: #0f172a;
        display: flex;
        flex-direction: column;
      }
      .top-bar {
        background: #ffffff;
        border-bottom: 1px solid #e2e8f0;
        padding: 0.7rem 1.5rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
      }
      .identity-group {
        display: flex;
        align-items: center;
        gap: 0.7rem;
      }
      .lead-badge-icon {
        width: 34px;
        height: 34px;
        border-radius: 9px;
        background: #10b981;
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .lead-badge-icon svg {
        width: 18px;
        height: 18px;
      }
      .identity-group h1 {
        margin: 0;
        font-size: 0.96rem;
        font-weight: 700;
      }
      .close-btn {
        width: 30px;
        height: 30px;
        border: none;
        border-radius: 7px;
        background: transparent;
        color: #64748b;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
      .close-btn:hover:not(:disabled) {
        background: #f1f5f9;
        color: #0f172a;
      }
      .close-btn svg {
        width: 16px;
        height: 16px;
      }
      .lead-form {
        flex: 1;
        display: flex;
        flex-direction: column;
      }
      .sections-wrap {
        padding: 1rem 1.5rem;
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
      }
      .section-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 0.85rem 1rem 1rem;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
      }
      .section-banner {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        background: #f8faff;
        border: 1px dashed #dbeafe;
        border-radius: 8px;
        padding: 0.42rem 0.75rem;
        margin-bottom: 0.85rem;
        color: #4f46e5;
      }
      .section-banner svg {
        width: 13px;
        height: 13px;
        flex-shrink: 0;
      }
      .section-banner h2 {
        margin: 0;
        font-size: 0.74rem;
        font-weight: 700;
        color: #1e293b;
      }
      .fields-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 0.75rem 1rem;
      }
      .field-item {
        display: flex;
        flex-direction: column;
        gap: 0.28rem;
      }
      .full-span {
        grid-column: 1 / -1;
      }
      label {
        font-size: 0.66rem;
        font-weight: 700;
        letter-spacing: 0.03em;
        color: #64748b;
      }
      .req {
        color: #dc2626;
      }
      input:not([type='checkbox']),
      select,
      textarea {
        width: 100%;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        font-size: 0.78rem;
        font-family: inherit;
        color: #0f172a;
        background: #ffffff;
        outline: none;
      }
      input:not([type='checkbox']),
      select {
        height: 34px;
        padding: 0 0.7rem;
      }
      textarea {
        padding: 0.5rem 0.7rem;
        resize: vertical;
        min-height: 68px;
      }
      input:not([type='checkbox']):focus,
      select:focus,
      textarea:focus {
        border-color: #4f46e5;
        box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.12);
      }
      input.has-error {
        border-color: #dc2626;
      }
      .error-text {
        font-size: 0.68rem;
        color: #dc2626;
      }
      .checkbox-label {
        display: inline-flex;
        align-items: center;
        gap: 0.48rem;
        font-size: 0.78rem;
        font-weight: 600;
        letter-spacing: 0;
        color: #334155;
        cursor: pointer;
      }
      .checkbox-label input[type='checkbox'] {
        width: 14px;
        height: 14px;
        accent-color: #10b981;
        cursor: pointer;
      }
      .bottom-bar {
        margin-top: auto;
        background: #ffffff;
        border-top: 1px solid #e2e8f0;
        padding: 0.75rem 1.5rem;
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 0.6rem;
      }
      .btn-save,
      .btn-cancel {
        height: 34px;
        padding: 0 1.05rem;
        border-radius: 8px;
        font-size: 0.78rem;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        cursor: pointer;
      }
      .btn-save svg {
        width: 14px;
        height: 14px;
      }
      .btn-save {
        border: none;
        background: #10b981;
        color: #ffffff;
      }
      .btn-save:hover:not(:disabled) {
        background: #059669;
      }
      .btn-cancel {
        border: 1px solid #e2e8f0;
        background: #ffffff;
        color: #475569;
      }
      .btn-cancel:hover:not(:disabled) {
        background: #f8fafc;
      }
      .btn-save:disabled,
      .btn-cancel:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
      @media (max-width: 960px) {
        .fields-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 640px) {
        .top-bar,
        .sections-wrap,
        .bottom-bar {
          padding-left: 1rem;
          padding-right: 1rem;
        }
        .fields-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class AddLeadComponent implements OnInit {
  private readonly leadService = inject(LeadService);
  private readonly alertService = inject(AlertService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly statusOptions = this.leadService.statusOptions;
  readonly assigneeOptions = this.leadService.assigneeOptions;
  readonly countryOptions = this.leadService.countryOptions;
  readonly companyOptions = this.leadService.companyOptions;
  readonly branchOptions = this.leadService.branchOptions;
  readonly departmentOptions = this.leadService.departmentOptions;
  readonly enquiryOptions = this.leadService.enquiryOptions;

  readonly submitted = signal(false);
  readonly isEditMode = signal(false);
  readonly loadingLead = signal(false);
  readonly saving = signal(false);

  private editingId: number | null = null;
  private preservedPriority: LeadPriority = '';
  private preservedStatusType = '';
  private preservedUserList = '';

  leadName = '';
  countryCode = '';
  phone = '';
  email = '';
  address = '';
  assignedToName = '';
  companyName = '';
  branchName = '';
  private readonly api = inject(ApiService);
  departmentName = '';
  sourceName = '';
  enquiryForName = '';
  selectedEnquiryItems: DropdownOption[] = [];
  readonly customFieldSections = signal<any[]>([]);
  readonly statusAssignmentOpen = signal(true);
  readonly statusTransferType = signal<number>(0);
  readonly statusIsFollow = signal(false);
  readonly statusIsRemark = signal(false);
  readonly lockedTransferId = signal<number | null>(null);

  selectedCountryCode: DropdownOption[] = [];
  selectedSource: DropdownOption[] = [];
  selectedPriority: DropdownOption[] = [];
  selectedStatus: DropdownOption[] = [];
  selectedCompany: DropdownOption[] = [];
  selectedBranch: DropdownOption[] = [];
  selectedDepartment: DropdownOption[] = [];
  selectedEmployee: DropdownOption[] = [];

  onPhoneInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digitsOnly = input.value.replace(/\D/g, '').slice(0, 10);
    input.value = digitsOnly;
    this.phone = digitsOnly;
  }

  onCountryCodeSelect(items: DropdownOption[]): void {
    this.selectedCountryCode = items;
    this.countryCode = items[0]?.label ?? '';
  }

  onSourceSelect(items: DropdownOption[]): void {
    this.selectedSource = items;
    this.sourceName = items[0]?.label ?? '';
  }

  onPrioritySelect(items: DropdownOption[]): void {
    this.selectedPriority = items;
    this.preservedPriority = items[0]?.label ?? '';
  }

  onStatusSelect(items: DropdownOption[]): void {
    this.selectedStatus = items;
    const name = items[0]?.label ?? '';
    this.statusName = name;
    this.onStatusChange(name, false);
  }

  onStatusChange(statusName: string, preserveExisting = false): void {
    if (!statusName) {
      this.statusTransferType.set(0);
      this.statusIsFollow.set(false);
      this.statusIsRemark.set(false);
      this.lockedTransferId.set(null);
      return;
    }
    this.api
      .get<{ success: boolean; data: any[] }>(`/web/status?search=${encodeURIComponent(statusName)}`)
      .subscribe({
        next: (res) => {
          const match = (res?.data ?? []).find(
            (s) => String(s.statusName || s.status_name).toLowerCase() === statusName.toLowerCase()
          );
          if (!match) return;
          const transferType = Number(match.isTransfer ?? match.is_transfer) || 0;
          const isFollow = Boolean(match.isFollow ?? match.is_follow);
          const isRemark = Boolean(match.isRemark ?? match.is_remark);
          const transferId =
            Number(
              match.transferId ??
                match.transfer_id ??
                match.transDepartmentId ??
                match.trans_department_id
            ) || null;
          const transferName =
            match.transferName ??
            match.transfer_name ??
            match.transDepartmentName ??
            match.trans_department_name ??
            '';

          this.statusTransferType.set(transferType);
          this.statusIsFollow.set(isFollow);
          this.statusIsRemark.set(isRemark);
          this.lockedTransferId.set(transferId);

          if (preserveExisting) {
            if (transferType === 1 && transferId && !this.departmentName) {
              this.departmentName = transferName;
              this.selectedDepartment = [{ id: transferId, label: transferName }];
            } else if (transferType === 2 && transferId && !this.branchName) {
              this.branchName = transferName;
              this.selectedBranch = [{ id: transferId, label: transferName }];
            } else if (transferType === 3 && transferId && !this.companyName) {
              this.companyName = transferName;
              this.selectedCompany = [{ id: transferId, label: transferName }];
            }
            return;
          }

          if (!isFollow) this.followUpDate = '';
          if (!isRemark) this.lossReason = '';

          this.selectedCompany = [];
          this.companyName = '';
          this.selectedBranch = [];
          this.branchName = '';
          this.selectedDepartment = [];
          this.departmentName = '';
          this.selectedEmployee = [];
          this.assignedToName = '';

          if (transferType === 1 && transferId) {
            this.departmentName = transferName;
            this.selectedDepartment = [{ id: transferId, label: transferName }];
          } else if (transferType === 2 && transferId) {
            this.branchName = transferName;
            this.selectedBranch = [{ id: transferId, label: transferName }];
          } else if (transferType === 3 && transferId) {
            this.companyName = transferName;
            this.selectedCompany = [{ id: transferId, label: transferName }];
          }
        },
      });
  }

  onCompanySelect(items: DropdownOption[]): void {
    this.selectedCompany = items;
    this.companyName = items[0]?.label ?? '';
    this.selectedBranch = [];
    this.branchName = '';
    this.selectedDepartment = [];
    this.departmentName = '';
    this.selectedEmployee = [];
    this.assignedToName = '';
  }

  onBranchSelect(items: DropdownOption[]): void {
    this.selectedBranch = items;
    this.branchName = items[0]?.label ?? '';
    this.selectedDepartment = [];
    this.departmentName = '';
    this.selectedEmployee = [];
    this.assignedToName = '';
  }

  onDepartmentSelect(items: DropdownOption[]): void {
    this.selectedDepartment = items;
    this.departmentName = items[0]?.label ?? '';
    this.selectedEmployee = [];
    this.assignedToName = '';
  }

  onEmployeeSelect(items: DropdownOption[]): void {
    this.selectedEmployee = items;
    this.assignedToName = items[0]?.label ?? '';
  }

  readonly customFieldsOpen = signal(true);
  readonly enquirySectionOpen = signal(true);
  readonly basicDetailsOpen = signal(true);
  readonly addressOpen = signal(true);
  readonly additionalDetailsOpen = signal(true);
  readonly collapsedSections = signal<Set<number>>(new Set());
  customFieldValues: Record<string, any> = {};

  getCustomFieldStaticOptions(cf: any): DropdownOption[] {
    if (!Array.isArray(cf._staticOptions)) {
      cf._staticOptions = (Array.isArray(cf.options) ? cf.options : []).map((opt: any) => ({
        id: Number(opt.optionId),
        label: String(opt.optionLabel ?? ''),
      }));
    }
    return cf._staticOptions;
  }

  getCustomFieldDropdownSelection(cf: any): DropdownOption[] {
    const val = this.customFieldValues[cf.fieldName];
    if (val === undefined || val === null || String(val).trim() === '') return [];
    const match = this.getCustomFieldStaticOptions(cf).find(
      (opt) => opt.label === String(val) || String(opt.id) === String(val)
    );
    return match ? [match] : [];
  }

  onCustomFieldDropdownSelect(cf: any, items: DropdownOption[]): void {
    this.customFieldValues[cf.fieldName] = items[0]?.label ?? '';
  }

  toggleSection(sectionId: number): void {
    const next = new Set(this.collapsedSections());
    if (next.has(sectionId)) {
      next.delete(sectionId);
    } else {
      next.add(sectionId);
    }
    this.collapsedSections.set(next);
  }

  isSectionOpen(sectionId: number): boolean {
    return !this.collapsedSections().has(sectionId);
  }

  isMultiOptionSelected(fieldName: string, optionLabel: string): boolean {
    const raw = this.customFieldValues[fieldName];
    const arr = Array.isArray(raw)
      ? raw
      : typeof raw === 'string' && raw
        ? raw.split(',').map((s) => s.trim())
        : [];
    return arr.includes(optionLabel);
  }

  toggleMultiOption(fieldName: string, optionLabel: string): void {
    const raw = this.customFieldValues[fieldName];
    const arr: string[] = Array.isArray(raw)
      ? [...raw]
      : typeof raw === 'string' && raw
        ? raw.split(',').map((s) => s.trim()).filter(Boolean)
        : [];
    const idx = arr.indexOf(optionLabel);
    if (idx >= 0) {
      arr.splice(idx, 1);
    } else {
      arr.push(optionLabel);
    }
    this.customFieldValues[fieldName] = arr.join(', ');
  }

  onEnquirySelectionChange(items: DropdownOption[]): void {
    this.selectedEnquiryItems = items;
    this.enquiryForName = items.map((i) => i.label).join(', ');
    this.loadCustomFieldsForEnquiries(items);
  }

  private readonly customFieldsRequest$ = new Subject<{
    ids: (string | number)[];
    isCreate: boolean;
  }>();

  constructor() {
    this.customFieldsRequest$
      .pipe(
        switchMap(({ ids, isCreate }) =>
          this.api.get<{ success: boolean; data: any[] }>(
            `/shared/leads/custom-fields?efIds=${ids.join(',')}&isCreate=${isCreate ? 1 : 0}`
          )
        )
      )
      .subscribe({
        next: (res) => this.customFieldSections.set(res?.data ?? []),
      });
  }

  loadCustomFieldsForEnquiries(items: DropdownOption[]): void {
    const ids = items.map((i) => i.id).filter(Boolean);
    if (ids.length === 0) {
      this.customFieldSections.set([]);
      return;
    }
    this.customFieldSections.set([]);
    const isCreate = !this.isEditMode();
    this.customFieldsRequest$.next({ ids, isCreate });
  }
  statusName: LeadStatus = '';
  followUpDate = '';
  minFollowUpDate = this.getTodayIso();
  lossReason = '';
  isFollow = false;

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) {
      this.api
        .get<{ success: boolean; data: { id: number; name: string }[] }>('/web/enquiry-for?isDefault=1')
        .subscribe({
          next: (res) => {
            const defaults = (res?.data ?? [])
              .slice(0, 1)
              .map((d) => ({ id: d.id, label: d.name }));
            if (defaults.length > 0) {
              this.selectedEnquiryItems = defaults;
              this.enquiryForName = defaults.map((d) => d.label).join(', ');
              this.loadCustomFieldsForEnquiries(defaults);
            }
          },
        });
      return;
    }

    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) {
      void this.router.navigate(['/leads']);
      return;
    }

    this.isEditMode.set(true);
    this.editingId = id;
    this.loadingLead.set(true);

    this.leadService
      .fetchLeadById(id)
      .pipe(finalize(() => this.loadingLead.set(false)))
      .subscribe({
        next: (existing) => {
          this.leadName = existing.leadName || '';
          this.countryCode = existing.countryCode || '';
          this.phone = existing.phone || existing.phoneNumber || '';
          this.email = existing.email || '';
          this.address = existing.address || '';
          this.sourceName = existing.sourceName || '';
          this.assignedToName = existing.assignedToName || existing.assignedTo || '';
          this.companyName = existing.companyName || '';
          this.branchName = existing.branchName || '';
          this.departmentName = existing.departmentName || '';
          this.enquiryForName = existing.enquiryForName || '';
          this.statusName = existing.statusName || '';
          this.followUpDate = existing.followUpDate ? existing.followUpDate.slice(0, 10) : '';
          this.minFollowUpDate = this.extractCreatedDateOnly(existing.createdAt) || this.getTodayIso();
          this.lossReason = existing.lossReason || existing.remarks || '';
          this.isFollow = Boolean(existing.isFollow);
          this.preservedPriority = existing.priorityName || existing.priority || '';
          this.preservedStatusType = existing.statusTypeName || '';
          this.preservedUserList = existing.userList || '';

          this.customFieldValues = { ...(existing.customFields ?? {}) };

          this.selectedCountryCode = this.countryCode
            ? [{ id: Number(existing.countryId) || 0, label: this.countryCode }]
            : [];
          this.selectedSource = this.sourceName
            ? [{ id: Number(existing.sourceId) || 0, label: this.sourceName }]
            : [];
          this.selectedPriority = this.preservedPriority
            ? [{ id: Number(existing.priorityId) || 0, label: this.preservedPriority }]
            : [];
          this.selectedStatus = this.statusName
            ? [{ id: Number(existing.statusId) || 0, label: this.statusName }]
            : [];
          this.selectedCompany = this.companyName
            ? [{ id: Number(existing.companyId) || 0, label: this.companyName }]
            : [];
          this.selectedBranch = this.branchName
            ? [{ id: Number(existing.branchId) || 0, label: this.branchName }]
            : [];
          this.selectedDepartment = this.departmentName
            ? [{ id: Number(existing.departmentId) || 0, label: this.departmentName }]
            : [];
          this.selectedEmployee = this.assignedToName
            ? [{ id: Number(existing.assignedToId) || 0, label: this.assignedToName }]
            : [];

          const rawItems = (existing.enquiryForItems ?? [])
            .filter((item) => item && (item.id || item.name))
            .map((item) => ({ id: Number(item.id) || 0, label: item.name }));
          const enquiryItems =
            rawItems.length > 0
              ? rawItems
              : existing.enquiryForId
              ? [{ id: Number(existing.enquiryForId), label: existing.enquiryForName || '' }]
              : [];
          if (enquiryItems.length > 0) {
            this.selectedEnquiryItems = enquiryItems;
            this.enquiryForName = enquiryItems.map((i) => i.label).join(', ');
            this.loadCustomFieldsForEnquiries(enquiryItems);
          }

          if (this.statusName) {
            this.onStatusChange(this.statusName, true);
          }
        },
        error: () => {
          void this.router.navigate(['/leads']);
        },
      });
  }

  onSubmit(): void {
    if (this.saving() || this.loadingLead()) {
      return;
    }

    this.submitted.set(true);
    if (!this.leadName.trim()) {
      void this.alertService.warning('Validation', 'Lead name is required.');
      return;
    }
    if (!/^\d{10}$/.test(this.phone.trim())) {
      void this.alertService.warning('Validation', 'Phone number must be 10 digits.');
      return;
    }

    for (const sec of this.customFieldSections()) {
      for (const cf of sec.fields ?? []) {
        if (!cf.isRequired) continue;
        let val: unknown;
        if (cf.fieldName === 'lead_name') val = this.leadName;
        else if (cf.fieldName === 'country_code') val = this.countryCode;
        else if (cf.fieldName === 'phone') val = this.phone;
        else if (cf.fieldName === 'email') val = this.email;
        else if (cf.fieldName === 'source_name') val = this.selectedSource[0]?.label ?? '';
        else if (cf.fieldName === 'address') val = this.address;
        else if (cf.fieldName === 'priority_name') val = this.preservedPriority;
        else val = this.customFieldValues[cf.fieldName];

        const empty =
          val === null ||
          val === undefined ||
          (typeof val === 'string' && !val.trim()) ||
          (Array.isArray(val) && val.length === 0);
        if (empty) {
          void this.alertService.warning('Validation', `${cf.fieldLabel} is required.`);
          return;
        }
      }
    }

    if (this.followUpDate && this.minFollowUpDate && this.followUpDate.slice(0, 10) < this.minFollowUpDate) {
      void this.alertService.warning('Validation', 'Follow-up date cannot be before the lead created date.');
      return;
    }

    const isLossStatus = /loss/i.test(this.preservedStatusType || '');
    const payload = {
      leadName: this.leadName,
      countryCode: this.countryCode,
      phone: this.phone,
      email: this.email,
      sourceId: this.selectedSource[0]?.id && this.selectedSource[0].id > 0 ? this.selectedSource[0].id : null,
      sourceName: this.selectedSource[0]?.label ?? this.sourceName ?? '',
      address: this.address,
      assignedToName: this.assignedToName,
      userList: this.preservedUserList,
      companyName: this.companyName,
      branchName: this.branchName,
      departmentName: this.departmentName,
      enquiryForId: this.selectedEnquiryItems[0]?.id ?? null,
      enquiryForName: this.enquiryForName,
      enquiryForItems: this.selectedEnquiryItems.map((i) => ({ id: i.id, name: i.label })),
      statusName: this.statusName,
      statusTypeName: this.preservedStatusType,
      priorityId: this.selectedPriority[0]?.id && this.selectedPriority[0].id > 0 ? this.selectedPriority[0].id : null,
      priorityName: this.selectedPriority[0]?.label ?? this.preservedPriority,
      followUpDate: this.followUpDate ? this.followUpDate.slice(0, 10) : '',
      remarks: this.lossReason,
      lossReason: isLossStatus ? this.lossReason : '',
      isFollow: this.isFollow,
      customFields: this.customFieldValues,
    };

    this.saving.set(true);

    if (this.isEditMode() && this.editingId !== null) {
      this.leadService
        .updateLead(this.editingId, payload)
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: (updated) => {
            void this.alertService
              .success(`Lead "${updated.leadName}" has been updated.`, 'Lead Updated')
              .then(() => {
                void this.router.navigate(['/leads']);
              });
          },
          error: () => {
            // Error alert handled by ApiService
          },
        });
      return;
    }

    this.leadService
      .addLead(payload)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (created) => {
          void this.alertService
            .success(`Lead "${created.leadName}" has been saved.`, 'Lead Saved')
            .then(() => {
              void this.router.navigate(['/leads']);
            });
        },
        error: () => {
          // Error alert handled by ApiService
        },
      });
  }

  onCancel(): void {
    void this.router.navigate(['/leads']);
  }

  private getTodayIso(): string {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }

  private extractCreatedDateOnly(raw: string | Date | null | undefined): string {
    if (!raw) return '';
    const dt = raw instanceof Date ? raw : new Date(raw);
    if (!Number.isNaN(dt.getTime())) {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
    }
    return typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : '';
  }
}
