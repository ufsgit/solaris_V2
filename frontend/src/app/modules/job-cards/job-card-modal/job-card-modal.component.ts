import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { JobCard, JobCardStatus, SaveJobCardPayload } from '../../../models/job-card.model';
import { ApiService } from '../../../services/api.service';
import { ServiceRequestService } from '../../../services/service-request.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import { DropdownComponent, SingleDropdownOption } from '../../../shared/components/dropdown/dropdown.component';

interface UserOptionRaw {
  id: number;
  fullName?: string;
  username?: string;
}

@Component({
  selector: 'app-job-card-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent, ActionButtonComponent],
  template: `
    @if (open) {
      <div class="modal-backdrop" (click)="close.emit()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h3>{{ jobCard ? 'Edit Job Card' : 'Create Job Card' }}</h3>
              <p class="modal-subtitle">
                {{ jobCard ? 'Update job card assignment and completion details' : 'Assign a technician and open a job card for a service request' }}
              </p>
            </div>
            <button type="button" class="close-btn" (click)="close.emit()" aria-label="Close">✕</button>
          </div>

          <form (ngSubmit)="submitForm()" class="modal-body">
            <div class="form-grid">
              <div class="form-field">
                <label>Job Card No <span class="req">*</span></label>
                <input
                  type="text"
                  [(ngModel)]="jobCardNo"
                  name="jobCardNo"
                  placeholder="e.g. JC-2026-001"
                  maxlength="50"
                  required
                />
              </div>

              <div class="form-field">
                <label>Status</label>
                <app-dropdown
                  [staticOptions]="statusOptions"
                  placeholder="Select status"
                  [selectedItems]="selectedStatusItems"
                  (selectionChange)="onStatusChange($event)"
                />
              </div>

              <div class="form-field">
                <label>Service Request <span class="req">*</span></label>
                <app-dropdown
                  [staticOptions]="serviceRequestOptions()"
                  placeholder="Select service request"
                  [selectedItems]="selectedServiceRequestItems"
                  (selectionChange)="onServiceRequestChange($event)"
                />
              </div>

              <div class="form-field">
                <label>Technician <span class="req">*</span></label>
                <app-dropdown
                  [staticOptions]="technicianOptions()"
                  placeholder="Select technician"
                  [selectedItems]="selectedTechnicianItems"
                  (selectionChange)="onTechnicianChange($event)"
                />
              </div>

              <div class="form-field">
                <label>Labour Charges</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  [(ngModel)]="labourCharges"
                  name="labourCharges"
                  placeholder="0.00"
                />
              </div>

              <div class="form-field">
                <label>Customer Signature URL</label>
                <input
                  type="url"
                  [(ngModel)]="customerSignatureUrl"
                  name="customerSignatureUrl"
                  placeholder="https://..."
                  maxlength="500"
                />
              </div>

              <div class="form-field full-width">
                <label>Feedback</label>
                <textarea
                  rows="3"
                  [(ngModel)]="feedback"
                  name="feedback"
                  placeholder="Customer or technician feedback..."
                ></textarea>
              </div>

              <div class="form-field checkbox-field full-width">
                <label class="checkbox-label">
                  <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
                  <span>Active</span>
                </label>
              </div>
            </div>

            @if (validationError) {
              <div class="error-banner">{{ validationError }}</div>
            }

            <div class="modal-footer">
              <app-action-button
                variant="secondary"
                type="button"
                label="Cancel"
                [fullWidth]="false"
                [disabled]="saving"
                (pressed)="close.emit()"
              ></app-action-button>
              <app-action-button
                variant="primary"
                type="submit"
                [label]="jobCard ? 'Update Job Card' : 'Create Job Card'"
                [fullWidth]="false"
                [disabled]="saving"
                [loading]="saving"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.55);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }
    .modal-card {
      width: 100%;
      max-width: 640px;
      background: var(--surface-card, #ffffff);
      border: 1px solid var(--border-subtle, #e2e8f0);
      border-radius: 14px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
      color: var(--text-primary, #0f172a);
      overflow: hidden;
    }
    .modal-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid var(--border-subtle, #e2e8f0);
    }
    .modal-header h3 {
      margin: 0;
      font-size: 1.125rem;
      font-weight: 600;
    }
    .modal-subtitle {
      margin: 0.25rem 0 0;
      font-size: 0.85rem;
      opacity: 0.7;
    }
    .close-btn {
      background: transparent;
      border: none;
      color: var(--text-primary, #0f172a);
      font-size: 1.15rem;
      line-height: 1;
      cursor: pointer;
      padding: 0.25rem;
      opacity: 0.7;
    }
    .close-btn:hover {
      opacity: 1;
    }
    .modal-body {
      padding: 1.25rem 1.5rem;
    }
    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
    }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 0.375rem;
    }
    .form-field.full-width {
      grid-column: 1 / -1;
    }
    .form-field label {
      font-size: 0.8125rem;
      font-weight: 500;
    }
    .req {
      color: #ef4444;
    }
    .form-field input[type='text'],
    .form-field input[type='number'],
    .form-field input[type='url'],
    .form-field textarea {
      width: 100%;
      box-sizing: border-box;
      padding: 0.55rem 0.75rem;
      border-radius: 8px;
      border: 1px solid var(--border-subtle, #e2e8f0);
      background: var(--color-surface-subtle, #ffffff);
      color: var(--text-primary, #0f172a);
      font-size: 0.875rem;
      font-family: inherit;
    }
    .form-field input:focus,
    .form-field textarea:focus {
      outline: none;
      border-color: var(--color-primary, #3b82f6);
    }
    .checkbox-label {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      cursor: pointer;
      font-size: 0.875rem;
    }
    .error-banner {
      margin-top: 1rem;
      padding: 0.65rem 0.85rem;
      border-radius: 8px;
      background: var(--color-error-soft, #fee2e2);
      color: var(--color-error-text, #991b1b);
      font-size: 0.85rem;
    }
    .modal-footer {
      margin-top: 1.25rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border-subtle, #e2e8f0);
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
    }
    @media (max-width: 640px) {
      .form-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class JobCardModalComponent implements OnInit, OnChanges {
  private readonly serviceRequestService = inject(ServiceRequestService);
  private readonly api = inject(ApiService);

  @Input() open = false;
  @Input() jobCard: JobCard | null = null;
  @Input() saving = false;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveJobCardPayload>();

  serviceRequestId: number | null = null;
  jobCardNo = '';
  technicianId: number | null = null;
  labourCharges = 0;
  customerSignatureUrl = '';
  feedback = '';
  status: JobCardStatus = 'OPEN';
  isActive = true;
  validationError = '';

  readonly serviceRequestOptions = signal<SingleDropdownOption[]>([]);
  readonly technicianOptions = signal<SingleDropdownOption[]>([]);

  readonly statusOptions: SingleDropdownOption[] = [
    { id: 1, label: 'OPEN' },
    { id: 2, label: 'IN_PROGRESS' },
    { id: 3, label: 'COMPLETED' },
    { id: 4, label: 'CANCELLED' },
  ];

  get selectedStatusItems(): SingleDropdownOption[] {
    return this.statusOptions.filter((o) => o.label === this.status);
  }

  get selectedServiceRequestItems(): SingleDropdownOption[] {
    if (!this.serviceRequestId) return [];
    return this.serviceRequestOptions().filter((o) => Number(o.id) === Number(this.serviceRequestId));
  }

  get selectedTechnicianItems(): SingleDropdownOption[] {
    if (!this.technicianId) return [];
    return this.technicianOptions().filter((o) => Number(o.id) === Number(this.technicianId));
  }

  ngOnInit(): void {
    this.loadDropdowns();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['jobCard'] || changes['open']) {
      this.resetForm();
    }
  }

  onStatusChange(items: SingleDropdownOption[]): void {
    this.status = (items?.[0]?.label as JobCardStatus) || 'OPEN';
  }

  onServiceRequestChange(items: SingleDropdownOption[]): void {
    this.serviceRequestId = items?.[0] ? Number(items[0].id) : null;
  }

  onTechnicianChange(items: SingleDropdownOption[]): void {
    this.technicianId = items?.[0] ? Number(items[0].id) : null;
  }

  private loadDropdowns(): void {
    this.serviceRequestService.getServiceRequests({ limit: 100 }).subscribe({
      next: (res) => {
        this.serviceRequestOptions.set(
          (res?.data || []).map((sr) => ({
            id: sr.id,
            label: sr.ticketNo ? `${sr.ticketNo}` : `SR #${sr.id}`,
          }))
        );
      },
      error: () => {
        this.serviceRequestOptions.set([]);
      },
    });

    this.api.get<{ data?: UserOptionRaw[] }>('/web/users?limit=100').subscribe({
      next: (res) => {
        this.technicianOptions.set(
          (res?.data || []).map((u) => ({
            id: u.id,
            label: u.fullName || u.username || `User #${u.id}`,
          }))
        );
      },
      error: () => {
        this.technicianOptions.set([]);
      },
    });
  }

  private resetForm(): void {
    this.validationError = '';
    if (this.jobCard) {
      this.serviceRequestId = this.jobCard.serviceRequestId;
      this.jobCardNo = this.jobCard.jobCardNo || '';
      this.technicianId = this.jobCard.technicianId;
      this.labourCharges = Number(this.jobCard.labourCharges ?? 0);
      this.customerSignatureUrl = this.jobCard.customerSignatureUrl || '';
      this.feedback = this.jobCard.feedback || '';
      this.status = this.jobCard.status || 'OPEN';
      this.isActive = this.jobCard.isActive ?? true;
    } else {
      this.serviceRequestId = null;
      this.jobCardNo = '';
      this.technicianId = null;
      this.labourCharges = 0;
      this.customerSignatureUrl = '';
      this.feedback = '';
      this.status = 'OPEN';
      this.isActive = true;
    }
  }

  submitForm(): void {
    if (this.saving) return;
    this.validationError = '';
    if (!this.jobCardNo.trim()) {
      this.validationError = 'Job Card No is required.';
      return;
    }
    if (!this.serviceRequestId) {
      this.validationError = 'Please select a Service Request.';
      return;
    }
    if (!this.technicianId) {
      this.validationError = 'Please select a Technician.';
      return;
    }

    this.save.emit({
      serviceRequestId: Number(this.serviceRequestId),
      jobCardNo: this.jobCardNo.trim(),
      technicianId: Number(this.technicianId),
      labourCharges: Number(this.labourCharges || 0),
      customerSignatureUrl: this.customerSignatureUrl.trim() || null,
      feedback: this.feedback.trim() || null,
      status: this.status,
      isActive: this.isActive,
    });
  }
}
