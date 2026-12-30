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
import {
  SaveServiceRequestPayload,
  ServiceRequest,
} from '../../../models/service-request.model';
import { ApiService } from '../../../services/api.service';
import { CustomerService } from '../../../services/customer.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import { DatePickerComponent } from '../../../shared/components/date-picker/date-picker.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

interface CompanyOptionRaw {
  companyId: number;
  companyName: string;
}

interface UserOptionRaw {
  id: number;
  fullName?: string;
  username?: string;
}

@Component({
  selector: 'app-service-request-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ActionButtonComponent,
    DatePickerComponent,
    DropdownComponent,
  ],
  template: `
    @if (open) {
      <div class="sr-modal-backdrop" (click)="close.emit()">
        <div class="sr-modal" (click)="$event.stopPropagation()">
          <div class="sr-modal-head">
            <h3>{{ serviceRequest ? 'Edit Service Request' : 'Add Service Request' }}</h3>
            <button type="button" class="sr-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="sr-modal-body" (ngSubmit)="onSubmit()">
            <div class="sr-grid">
              <label class="sr-field">
                <span>Ticket No *</span>
                <input
                  type="text"
                  [(ngModel)]="ticketNo"
                  name="ticketNo"
                  placeholder="e.g. SR-2026-001"
                  maxlength="50"
                  required
                />
              </label>

              <div class="sr-field">
                <span>Status</span>
                <app-dropdown
                  [staticOptions]="statusOptions"
                  placeholder="Select status"
                  [selectedItems]="selectedStatusItems"
                  (selectionChange)="onStatusChange($event)"
                />
              </div>

              <div class="sr-field">
                <span>Company *</span>
                <app-dropdown
                  [staticOptions]="companyOptions()"
                  placeholder="Select company"
                  [selectedItems]="selectedCompanyItems"
                  (selectionChange)="onCompanyChange($event)"
                />
              </div>

              <div class="sr-field">
                <span>Customer *</span>
                <app-dropdown
                  [staticOptions]="customerOptions()"
                  placeholder="Select customer"
                  [selectedItems]="selectedCustomerItems"
                  (selectionChange)="onCustomerChange($event)"
                />
              </div>

              <div class="sr-field">
                <span>Assigned Technician</span>
                <app-dropdown
                  [staticOptions]="techOptions()"
                  placeholder="Select technician"
                  [selectedItems]="selectedTechItems"
                  (selectionChange)="onTechChange($event)"
                />
              </div>

              <label class="sr-field">
                <span>Scheduled Date</span>
                <app-date-picker [(ngModel)]="scheduledDate" name="scheduledDate" />
              </label>

              <label class="sr-field sr-full">
                <span>Project ID (Optional)</span>
                <input
                  type="number"
                  [(ngModel)]="projectId"
                  name="projectId"
                  min="1"
                  placeholder="Optional project ID"
                />
              </label>
            </div>

            <label class="sr-field">
              <span>Issue Description *</span>
              <textarea
                [(ngModel)]="issueDescription"
                name="issueDescription"
                rows="3"
                placeholder="Describe the issue..."
                required
              ></textarea>
            </label>

            <label class="sr-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="sr-modal-actions">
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
                [label]="serviceRequest ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .sr-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .sr-modal {
        width: 100%;
        max-width: 580px;
        max-height: 90vh;
        overflow-y: auto;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .sr-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .sr-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .sr-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .sr-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .sr-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      .sr-full {
        grid-column: 1 / -1;
      }
      @media (max-width: 560px) {
        .sr-grid {
          grid-template-columns: 1fr;
        }
      }
      .sr-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .sr-field input[type='text'],
      .sr-field input[type='number'],
      .sr-field textarea {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
        font-family: inherit;
      }
      .sr-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .sr-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class ServiceRequestModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);
  private readonly customerService = inject(CustomerService);

  @Input() open = false;
  @Input() saving = false;
  @Input() serviceRequest: ServiceRequest | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveServiceRequestPayload>();

  readonly companyOptions = signal<SingleDropdownOption[]>([]);
  readonly customerOptions = signal<SingleDropdownOption[]>([]);
  readonly techOptions = signal<SingleDropdownOption[]>([{ id: 0, label: 'Unassigned' }]);
  readonly statusOptions: SingleDropdownOption[] = [
    { id: 1, label: 'OPEN' },
    { id: 2, label: 'ASSIGNED' },
    { id: 3, label: 'IN_PROGRESS' },
    { id: 4, label: 'RESOLVED' },
    { id: 5, label: 'CLOSED' },
  ];

  ticketNo = '';
  companyId: number | null = null;
  customerId: number | null = null;
  projectId: number | null = null;
  assignedTechId: number | null = null;
  scheduledDate = '';
  issueDescription = '';
  status = 'OPEN';
  isActive = true;

  get selectedStatusItems(): SingleDropdownOption[] {
    return this.statusOptions.filter((s) => s.label === this.status);
  }

  get selectedCompanyItems(): SingleDropdownOption[] {
    if (!this.companyId) return [];
    const found = this.companyOptions().find((o) => o.id === this.companyId);
    return found ? [found] : [{ id: this.companyId, label: `Company #${this.companyId}` }];
  }

  get selectedCustomerItems(): SingleDropdownOption[] {
    if (!this.customerId) return [];
    const found = this.customerOptions().find((o) => o.id === this.customerId);
    return found ? [found] : [{ id: this.customerId, label: `Customer #${this.customerId}` }];
  }

  get selectedTechItems(): SingleDropdownOption[] {
    if (!this.assignedTechId) return [this.techOptions()[0]];
    const found = this.techOptions().find((o) => o.id === this.assignedTechId);
    return found ? [found] : [{ id: this.assignedTechId, label: `User #${this.assignedTechId}` }];
  }

  ngOnInit(): void {
    this.api.get<{ data?: CompanyOptionRaw[] }>('/web/companies?limit=100').subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((c) => ({
          id: Number(c.companyId),
          label: c.companyName || `Company #${c.companyId}`,
        }));
        this.companyOptions.set(list);
      },
    });

    this.customerService.getCustomers({ limit: 100 }).subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((c) => ({
          id: Number(c.id),
          label: c.name || `Customer #${c.id}`,
        }));
        this.customerOptions.set(list);
      },
    });

    this.api.get<{ data?: UserOptionRaw[] }>('/web/users?limit=100').subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((u) => ({
          id: Number(u.id),
          label: u.fullName || u.username || `User #${u.id}`,
        }));
        this.techOptions.set([{ id: 0, label: 'Unassigned' }, ...list]);
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['serviceRequest']) {
      if (this.serviceRequest) {
        this.ticketNo = this.serviceRequest.ticketNo;
        this.companyId = this.serviceRequest.companyId;
        this.customerId = this.serviceRequest.customerId;
        this.projectId = this.serviceRequest.projectId ?? null;
        this.assignedTechId = this.serviceRequest.assignedTechId ?? null;
        this.scheduledDate = this.serviceRequest.scheduledDate || '';
        this.issueDescription = this.serviceRequest.issueDescription || '';
        this.status = this.serviceRequest.status || 'OPEN';
        this.isActive = this.serviceRequest.isActive;
      } else if (this.open) {
        this.ticketNo = '';
        this.companyId = null;
        this.customerId = null;
        this.projectId = null;
        this.assignedTechId = null;
        this.scheduledDate = '';
        this.issueDescription = '';
        this.status = 'OPEN';
        this.isActive = true;
      }
    }
  }

  onStatusChange(items: SingleDropdownOption[]): void {
    this.status = items[0]?.label || 'OPEN';
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.companyId = items[0]?.id ?? null;
  }

  onCustomerChange(items: SingleDropdownOption[]): void {
    this.customerId = items[0]?.id ?? null;
  }

  onTechChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.assignedTechId = id > 0 ? id : null;
  }

  onSubmit(): void {
    const trimmedTicket = this.ticketNo.trim();
    const trimmedDesc = this.issueDescription.trim();
    if (!trimmedTicket || !trimmedDesc || !this.companyId || !this.customerId) return;

    this.save.emit({
      ticketNo: trimmedTicket,
      companyId: Number(this.companyId),
      customerId: Number(this.customerId),
      projectId:
        this.projectId !== null &&
        this.projectId !== undefined &&
        this.projectId !== ('' as unknown as number)
          ? Number(this.projectId)
          : null,
      assignedTechId: this.assignedTechId,
      scheduledDate: this.scheduledDate || '',
      issueDescription: trimmedDesc,
      status: this.status || 'OPEN',
      isActive: this.isActive,
    });
  }
}
