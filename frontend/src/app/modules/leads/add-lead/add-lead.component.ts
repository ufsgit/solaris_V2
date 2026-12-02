import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AlertService } from '../../../services/alert.service';
import { LeadPriority, LeadStatus } from '../lead.model';
import { LeadService } from '../lead.service';

@Component({
  selector: 'app-add-lead',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="full-page">
      <header class="page-header">
        <a routerLink="/leads" class="back-link">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
          <span>Back to Lead Management</span>
        </a>

        <div class="header-text">
          <h1>{{ isEditMode() ? 'Edit Lead' : 'Add New Lead' }}</h1>
        </div>
      </header>

      <form (ngSubmit)="onSubmit()" novalidate class="lead-form">
        <section class="form-section">
          <h2 class="section-title">Basic Details</h2>
          <div class="form-grid">
            <div class="form-field">
              <label for="lead_name">Lead Name <span class="req">*</span></label>
              <input
                id="lead_name"
                name="lead_name"
                type="text"
                [class.has-error]="submitted() && !leadName.trim()"
                placeholder="Enter lead name"
                [(ngModel)]="leadName"
                required
              />
              @if (submitted() && !leadName.trim()) {
                <span class="error-text">Lead name is required.</span>
              }
            </div>

            <div class="form-field">
              <label for="country_code">Country Code</label>
              <input
                id="country_code"
                name="country_code"
                type="text"
                list="countryCodeOptions"
                placeholder="e.g. +91"
                [(ngModel)]="countryCode"
              />
              <datalist id="countryCodeOptions">
                @for (c of countryOptions(); track c.name + c.phoneCode) {
                  <option [value]="c.phoneCode">{{ c.name }} ({{ c.phoneCode }})</option>
                }
              </datalist>
            </div>

            <div class="form-field">
              <label for="phone">Phone Number <span class="req">*</span></label>
              <input
                id="phone"
                name="phone"
                type="tel"
                [class.has-error]="submitted() && !phone.trim()"
                placeholder="Enter phone number"
                [(ngModel)]="phone"
                required
              />
              @if (submitted() && !phone.trim()) {
                <span class="error-text">Phone number is required.</span>
              }
            </div>

            <div class="form-field">
              <label for="email">Email Address</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="Enter email address"
                [(ngModel)]="email"
              />
            </div>

            <div class="form-field">
              <label for="status_name">Status</label>
              <select id="status_name" name="status_name" [(ngModel)]="statusName">
                <option value="">Select Status</option>
                @for (status of statusOptions(); track status) {
                  <option [value]="status">{{ status }}</option>
                }
              </select>
            </div>

            <div class="form-field">
              <label for="status_type_name">Status Type</label>
              <select id="status_type_name" name="status_type_name" [(ngModel)]="statusTypeName">
                <option value="">Select Status Type</option>
                @for (st of statusTypeOptions(); track st) {
                  <option [value]="st">{{ st }}</option>
                }
              </select>
            </div>

            <div class="form-field">
              <label for="priority_name">Priority</label>
              <select id="priority_name" name="priority_name" [(ngModel)]="priorityName">
                <option value="">Select Priority</option>
                @for (p of priorityOptions(); track p) {
                  <option [value]="p">{{ p }}</option>
                }
              </select>
            </div>

            <div class="form-field">
              <label for="assigned_to_name">Assigned To</label>
              <select id="assigned_to_name" name="assigned_to_name" [(ngModel)]="assignedToName">
                <option value="">Select Assignee</option>
                @for (person of assigneeOptions(); track person) {
                  <option [value]="person">{{ person }}</option>
                }
              </select>
            </div>
          </div>
        </section>

        <section class="form-section">
          <h2 class="section-title">Address</h2>
          <div class="form-grid">
            <div class="form-field full-span">
              <label for="address">Address</label>
              <textarea
                id="address"
                name="address"
                rows="3"
                placeholder="Enter full address..."
                [(ngModel)]="address"
              ></textarea>
            </div>
          </div>
        </section>

        <section class="form-section">
          <h2 class="section-title">Additional Details</h2>
          <div class="form-grid">
            <div class="form-field">
              <label for="company_name">Company Name</label>
              <input
                id="company_name"
                name="company_name"
                type="text"
                list="companyOptionsList"
                placeholder="Enter or select company name"
                [(ngModel)]="companyName"
              />
              <datalist id="companyOptionsList">
                @for (comp of companyOptions(); track comp) {
                  <option [value]="comp">{{ comp }}</option>
                }
              </datalist>
            </div>

            <div class="form-field">
              <label for="branch_name">Branch Name</label>
              <select id="branch_name" name="branch_name" [(ngModel)]="branchName">
                <option value="">Select Branch</option>
                @for (b of branchOptions(); track b) {
                  <option [value]="b">{{ b }}</option>
                }
              </select>
            </div>

            <div class="form-field">
              <label for="department_name">Department Name</label>
              <select id="department_name" name="department_name" [(ngModel)]="departmentName">
                <option value="">Select Department</option>
                @for (d of departmentOptions(); track d) {
                  <option [value]="d">{{ d }}</option>
                }
              </select>
            </div>

            <div class="form-field">
              <label for="enquiry_for_name">Enquiry For</label>
              <select id="enquiry_for_name" name="enquiry_for_name" [(ngModel)]="enquiryForName">
                <option value="">Select Enquiry For</option>
                @for (ef of enquiryOptions(); track ef) {
                  <option [value]="ef">{{ ef }}</option>
                }
              </select>
            </div>

            <div class="form-field">
              <label for="follow_up_date">Follow-up Date</label>
              <input
                id="follow_up_date"
                name="follow_up_date"
                type="datetime-local"
                [(ngModel)]="followUpDate"
              />
            </div>

            <div class="form-field">
              <label for="user_list">User List</label>
              <input
                id="user_list"
                name="user_list"
                type="text"
                placeholder="Enter user list"
                [(ngModel)]="userList"
              />
            </div>

            <div class="form-field full-span">
              <label for="loss_reason">Loss Reason</label>
              <textarea
                id="loss_reason"
                name="loss_reason"
                rows="3"
                placeholder="Enter loss reason (if applicable)..."
                [(ngModel)]="lossReason"
              ></textarea>
            </div>

            <div class="form-field full-span">
              <label class="checkbox-label">
                <input
                  type="checkbox"
                  name="is_follow"
                  [(ngModel)]="isFollow"
                />
                <span>Follow-up Required</span>
              </label>
            </div>
          </div>
        </section>

        <div class="form-actions">
          <button type="button" class="btn-secondary" [disabled]="saving()" (click)="onCancel()">
            Cancel
          </button>
          <button type="submit" class="btn-primary" [disabled]="saving() || loadingLead()">
            {{ saving() ? 'Saving...' : isEditMode() ? 'Update Lead' : 'Save Lead' }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [
    `
      .full-page {
        min-height: 100vh;
        width: 100%;
        background: #ffffff;
        color: #0f172a;
        padding: 2rem 3rem;
        display: flex;
        flex-direction: column;
      }
      .page-header {
        padding-bottom: 1.25rem;
        margin-bottom: 1.75rem;
        border-bottom: 1px solid #e2e8f0;
      }
      .back-link {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        text-decoration: none;
        color: #64748b;
        font-size: 0.86rem;
        font-weight: 500;
        margin-bottom: 0.75rem;
      }
      .back-link svg {
        width: 16px;
        height: 16px;
      }
      .back-link:hover {
        color: #2563eb;
      }
      .header-text h1 {
        margin: 0;
        font-size: 1.5rem;
        font-weight: 700;
        letter-spacing: -0.01em;
      }
      .lead-form {
        flex: 1;
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 2rem;
      }
      .form-section {
        display: flex;
        flex-direction: column;
        gap: 1.15rem;
        padding-bottom: 1.75rem;
        border-bottom: 1px solid #f1f5f9;
      }
      .form-section:last-of-type {
        border-bottom: none;
        padding-bottom: 0;
      }
      .section-title {
        margin: 0;
        font-size: 1rem;
        font-weight: 700;
        color: #0f172a;
      }
      .form-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 1.25rem 2rem;
        width: 100%;
      }
      .form-field {
        display: flex;
        flex-direction: column;
        gap: 0.45rem;
      }
      .full-span {
        grid-column: 1 / -1;
      }
      label {
        font-size: 0.84rem;
        font-weight: 600;
        color: #334155;
      }
      .checkbox-label {
        display: inline-flex;
        align-items: center;
        gap: 0.55rem;
        cursor: pointer;
      }
      .checkbox-label input[type='checkbox'] {
        width: 16px;
        height: 16px;
        padding: 0;
        accent-color: #2563eb;
        cursor: pointer;
      }
      .req {
        color: #dc2626;
      }
      input:not([type='checkbox']),
      select,
      textarea {
        width: 100%;
        padding: 0.68rem 0.9rem;
        border: 1px solid #cbd5e1;
        border-radius: 7px;
        font-size: 0.9rem;
        font-family: inherit;
        color: #0f172a;
        background: #ffffff;
        outline: none;
      }
      input:not([type='checkbox']):focus,
      select:focus,
      textarea:focus {
        border-color: #2563eb;
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14);
      }
      input.has-error {
        border-color: #dc2626;
      }
      textarea {
        resize: vertical;
        min-height: 90px;
      }
      .error-text {
        font-size: 0.78rem;
        color: #dc2626;
      }
      .form-actions {
        margin-top: auto;
        padding-top: 1.5rem;
        display: flex;
        justify-content: flex-end;
        gap: 0.75rem;
        border-top: 1px solid #e2e8f0;
      }
      .btn-primary,
      .btn-secondary {
        height: 40px;
        padding: 0 1.4rem;
        border-radius: 7px;
        font-size: 0.88rem;
        font-weight: 600;
        cursor: pointer;
      }
      .btn-primary {
        border: none;
        background: #2563eb;
        color: #ffffff;
      }
      .btn-primary:hover:not(:disabled) {
        background: #1d4ed8;
      }
      .btn-secondary {
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #334155;
      }
      .btn-secondary:hover:not(:disabled) {
        background: #f8fafc;
      }
      @media (max-width: 768px) {
        .full-page {
          padding: 1.5rem 1.25rem;
        }
        .form-grid {
          grid-template-columns: 1fr;
          gap: 1.15rem;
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
  readonly statusTypeOptions = this.leadService.statusTypeOptions;
  readonly priorityOptions = this.leadService.priorityOptions;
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

  leadName = '';
  countryCode = '';
  phone = '';
  email = '';
  address = '';
  assignedToName = '';
  userList = '';
  companyName = '';
  branchName = '';
  departmentName = '';
  enquiryForName = '';
  statusName: LeadStatus = '';
  statusTypeName = '';
  priorityName: LeadPriority = '';
  followUpDate = '';
  lossReason = '';
  isFollow = false;

  ngOnInit(): void {
    this.leadService.loadOptions().subscribe({ error: () => {} });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) return;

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
          this.leadName = existing.leadName;
          this.countryCode = existing.countryCode;
          this.phone = existing.phone || existing.phoneNumber;
          this.email = existing.email;
          this.address = existing.address;
          this.assignedToName = existing.assignedToName || existing.assignedTo;
          this.userList = existing.userList;
          this.companyName = existing.companyName;
          this.branchName = existing.branchName;
          this.departmentName = existing.departmentName;
          this.enquiryForName = existing.enquiryForName || existing.enquiryFor;
          this.statusName = existing.statusName;
          this.statusTypeName = existing.statusTypeName;
          this.priorityName = existing.priorityName || existing.priority;
          this.followUpDate = existing.followUpDate;
          this.lossReason = existing.lossReason;
          this.isFollow = existing.isFollow;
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
    if (!this.leadName.trim() || !this.phone.trim()) {
      return;
    }

    const payload = {
      leadName: this.leadName,
      countryCode: this.countryCode,
      phone: this.phone,
      email: this.email,
      address: this.address,
      assignedToName: this.assignedToName,
      userList: this.userList,
      companyName: this.companyName,
      branchName: this.branchName,
      departmentName: this.departmentName,
      enquiryForName: this.enquiryForName,
      statusName: this.statusName,
      statusTypeName: this.statusTypeName,
      priorityName: this.priorityName,
      followUpDate: this.followUpDate,
      lossReason: this.lossReason,
      isFollow: this.isFollow,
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
}
