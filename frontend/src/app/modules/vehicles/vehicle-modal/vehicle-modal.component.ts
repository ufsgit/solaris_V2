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
import { SaveVehiclePayload, Vehicle } from '../../../models/vehicle.model';
import { ApiService } from '../../../services/api.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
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
  selector: 'app-vehicle-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent, ActionButtonComponent],
  template: `
    @if (open) {
      <div class="modal-backdrop" (click)="close.emit()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h3>{{ vehicle ? 'Edit Vehicle' : 'Add Vehicle' }}</h3>
              <p class="modal-subtitle">
                {{ vehicle ? 'Update vehicle registration, insurance, and technician assignment' : 'Register a new field service vehicle' }}
              </p>
            </div>
            <button type="button" class="close-btn" (click)="close.emit()" aria-label="Close">✕</button>
          </div>

          <form (ngSubmit)="submitForm()" class="modal-body">
            <div class="form-grid">
              <div class="form-field">
                <label>Company <span class="req">*</span></label>
                <app-dropdown
                  [staticOptions]="companyOptions()"
                  placeholder="Select company"
                  [selectedItems]="selectedCompanyItems"
                  (selectionChange)="onCompanyChange($event)"
                />
              </div>

              <div class="form-field">
                <label>Registration Number <span class="req">*</span></label>
                <input
                  type="text"
                  [(ngModel)]="regNumber"
                  name="regNumber"
                  placeholder="e.g. MH-12-AB-1234"
                  maxlength="50"
                  required
                />
              </div>

              <div class="form-field">
                <label>Model <span class="req">*</span></label>
                <input
                  type="text"
                  [(ngModel)]="model"
                  name="model"
                  placeholder="e.g. Tata Ace Gold"
                  maxlength="150"
                  required
                />
              </div>

              <div class="form-field">
                <label>Assigned Technician</label>
                <app-dropdown
                  [staticOptions]="technicianOptions()"
                  placeholder="Select technician"
                  [selectedItems]="selectedTechnicianItems"
                  (selectionChange)="onTechnicianChange($event)"
                />
              </div>

              <div class="form-field">
                <label>Insurance Expiry</label>
                <input
                  type="date"
                  [(ngModel)]="insuranceExpiry"
                  name="insuranceExpiry"
                />
              </div>

              <div class="form-field">
                <label>RC Document URL</label>
                <input
                  type="url"
                  [(ngModel)]="rcDocUrl"
                  name="rcDocUrl"
                  placeholder="https://..."
                  maxlength="500"
                />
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
                [label]="vehicle ? 'Update Vehicle' : 'Add Vehicle'"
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
    .form-field input[type='date'],
    .form-field input[type='url'] {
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
    .form-field input:focus {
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
export class VehicleModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);

  @Input() open = false;
  @Input() vehicle: Vehicle | null = null;
  @Input() saving = false;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveVehiclePayload>();

  companyId: number | null = null;
  regNumber = '';
  model = '';
  insuranceExpiry = '';
  rcDocUrl = '';
  assignedTechId: number | null = null;
  isActive = true;
  validationError = '';

  readonly companyOptions = signal<SingleDropdownOption[]>([]);
  readonly technicianOptions = signal<SingleDropdownOption[]>([
    { id: 0, label: 'Unassigned' },
  ]);

  get selectedCompanyItems(): SingleDropdownOption[] {
    if (!this.companyId) return [];
    return this.companyOptions().filter((o) => Number(o.id) === Number(this.companyId));
  }

  get selectedTechnicianItems(): SingleDropdownOption[] {
    if (!this.assignedTechId) return [this.technicianOptions()[0]];
    return this.technicianOptions().filter(
      (o) => Number(o.id) === Number(this.assignedTechId)
    );
  }

  ngOnInit(): void {
    this.loadDropdowns();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['vehicle'] || changes['open']) {
      this.resetForm();
    }
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.companyId = items?.[0] ? Number(items[0].id) : null;
  }

  onTechnicianChange(items: SingleDropdownOption[]): void {
    const selected = Number(items?.[0]?.id ?? 0);
    this.assignedTechId = selected > 0 ? selected : null;
  }

  private loadDropdowns(): void {
    this.api.get<{ data?: CompanyOptionRaw[] }>('/web/companies?limit=100').subscribe({
      next: (res) => {
        this.companyOptions.set(
          (res?.data || []).map((c) => ({
            id: c.companyId,
            label: c.companyName || `Company #${c.companyId}`,
          }))
        );
      },
      error: () => {
        this.companyOptions.set([]);
      },
    });

    this.api.get<{ data?: UserOptionRaw[] }>('/web/users?limit=100').subscribe({
      next: (res) => {
        const users = (res?.data || []).map((u) => ({
          id: u.id,
          label: u.fullName || u.username || `User #${u.id}`,
        }));
        this.technicianOptions.set([{ id: 0, label: 'Unassigned' }, ...users]);
      },
      error: () => {
        this.technicianOptions.set([{ id: 0, label: 'Unassigned' }]);
      },
    });
  }

  private resetForm(): void {
    this.validationError = '';
    if (this.vehicle) {
      this.companyId = this.vehicle.companyId;
      this.regNumber = this.vehicle.regNumber || '';
      this.model = this.vehicle.model || '';
      this.insuranceExpiry = this.vehicle.insuranceExpiry || '';
      this.rcDocUrl = this.vehicle.rcDocUrl || '';
      this.assignedTechId = this.vehicle.assignedTechId ?? null;
      this.isActive = this.vehicle.isActive ?? true;
    } else {
      this.companyId = null;
      this.regNumber = '';
      this.model = '';
      this.insuranceExpiry = '';
      this.rcDocUrl = '';
      this.assignedTechId = null;
      this.isActive = true;
    }
  }

  submitForm(): void {
    if (this.saving) return;
    this.validationError = '';
    if (!this.companyId) {
      this.validationError = 'Please select a Company.';
      return;
    }
    if (!this.regNumber.trim()) {
      this.validationError = 'Registration Number is required.';
      return;
    }
    if (!this.model.trim()) {
      this.validationError = 'Model is required.';
      return;
    }

    this.save.emit({
      companyId: Number(this.companyId),
      regNumber: this.regNumber.trim(),
      model: this.model.trim(),
      insuranceExpiry: this.insuranceExpiry || null,
      rcDocUrl: this.rcDocUrl.trim() || null,
      assignedTechId: this.assignedTechId ? Number(this.assignedTechId) : null,
      isActive: this.isActive,
    });
  }
}
