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
  SaveVehicleLogPayload,
  VehicleLog,
  VehicleLogType,
} from '../../../models/vehicle-log.model';
import { ServiceRequestService } from '../../../services/service-request.service';
import { VehicleService } from '../../../services/vehicle.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

@Component({
  selector: 'app-vehicle-log-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent, ActionButtonComponent],
  template: `
    @if (open) {
      <div class="modal-backdrop" (click)="close.emit()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h3>{{ log ? 'Edit Vehicle Log' : 'Add Vehicle Log' }}</h3>
              <p class="modal-subtitle">
                {{ log ? 'Update maintenance, fuel, or trip log details' : 'Record a maintenance, fuel, or trip entry for a vehicle' }}
              </p>
            </div>
            <button type="button" class="close-btn" (click)="close.emit()" aria-label="Close">✕</button>
          </div>

          <form (ngSubmit)="submitForm()" class="modal-body">
            <div class="form-grid">
              <div class="form-field">
                <label>Vehicle <span class="req">*</span></label>
                <app-dropdown
                  [staticOptions]="vehicleOptions()"
                  placeholder="Select vehicle"
                  [selectedItems]="selectedVehicleItems"
                  (selectionChange)="onVehicleChange($event)"
                />
              </div>

              <div class="form-field">
                <label>Log Type <span class="req">*</span></label>
                <app-dropdown
                  [staticOptions]="logTypeOptions"
                  placeholder="Select log type"
                  [selectedItems]="selectedLogTypeItems"
                  (selectionChange)="onLogTypeChange($event)"
                />
              </div>

              <div class="form-field">
                <label>Service Request</label>
                <app-dropdown
                  [staticOptions]="serviceRequestOptions()"
                  placeholder="Optional service request"
                  [selectedItems]="selectedServiceRequestItems"
                  (selectionChange)="onServiceRequestChange($event)"
                />
              </div>

              <div class="form-field">
                <label>Log Date <span class="req">*</span></label>
                <input
                  type="date"
                  [(ngModel)]="logDate"
                  name="logDate"
                  required
                />
              </div>

              <div class="form-field">
                <label>Cost</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  [(ngModel)]="cost"
                  name="cost"
                  placeholder="0.00"
                />
              </div>

              <div class="form-field checkbox-row">
                <label class="checkbox-label">
                  <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
                  <span>Active</span>
                </label>
              </div>

              <div class="form-field full-width">
                <label>Notes</label>
                <textarea
                  rows="3"
                  [(ngModel)]="notes"
                  name="notes"
                  placeholder="Trip details, fuel station, or maintenance work..."
                ></textarea>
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
                [label]="log ? 'Update Log' : 'Add Log'"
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
    .form-field input[type='date'],
    .form-field input[type='number'],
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
    .checkbox-row {
      justify-content: flex-end;
      padding-bottom: 0.45rem;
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
      .checkbox-row {
        padding-bottom: 0;
      }
    }
  `],
})
export class VehicleLogModalComponent implements OnInit, OnChanges {
  private readonly vehicleService = inject(VehicleService);
  private readonly serviceRequestService = inject(ServiceRequestService);

  @Input() open = false;
  @Input() log: VehicleLog | null = null;
  @Input() saving = false;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveVehicleLogPayload>();

  vehicleId: number | null = null;
  serviceRequestId: number | null = null;
  logType: VehicleLogType = 'maintenance';
  cost = 0;
  logDate = '';
  notes = '';
  isActive = true;
  validationError = '';

  readonly vehicleOptions = signal<SingleDropdownOption[]>([]);
  readonly serviceRequestOptions = signal<SingleDropdownOption[]>([
    { id: 0, label: 'None' },
  ]);
  readonly logTypeOptions: SingleDropdownOption[] = [
    { id: 1, label: 'maintenance' },
    { id: 2, label: 'fuel' },
    { id: 3, label: 'trip' },
  ];

  get selectedVehicleItems(): SingleDropdownOption[] {
    if (!this.vehicleId) return [];
    return this.vehicleOptions().filter((o) => Number(o.id) === Number(this.vehicleId));
  }

  get selectedLogTypeItems(): SingleDropdownOption[] {
    return this.logTypeOptions.filter((o) => o.label === this.logType);
  }

  get selectedServiceRequestItems(): SingleDropdownOption[] {
    if (!this.serviceRequestId) return [this.serviceRequestOptions()[0]];
    return this.serviceRequestOptions().filter(
      (o) => Number(o.id) === Number(this.serviceRequestId)
    );
  }

  ngOnInit(): void {
    this.loadDropdowns();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['log'] || changes['open']) {
      this.resetForm();
    }
  }

  onVehicleChange(items: SingleDropdownOption[]): void {
    this.vehicleId = items?.[0] ? Number(items[0].id) : null;
  }

  onLogTypeChange(items: SingleDropdownOption[]): void {
    this.logType = (items?.[0]?.label as VehicleLogType) || 'maintenance';
  }

  onServiceRequestChange(items: SingleDropdownOption[]): void {
    const selected = Number(items?.[0]?.id ?? 0);
    this.serviceRequestId = selected > 0 ? selected : null;
  }

  private loadDropdowns(): void {
    this.vehicleService.getVehicles({ limit: 100 }).subscribe({
      next: (res) => {
        this.vehicleOptions.set(
          (res?.data || []).map((v) => ({
            id: v.id,
            label: v.model ? `${v.regNumber} (${v.model})` : v.regNumber,
          }))
        );
      },
      error: () => {
        this.vehicleOptions.set([]);
      },
    });

    this.serviceRequestService.getServiceRequests({ limit: 100 }).subscribe({
      next: (res) => {
        const list = (res?.data || []).map((sr) => ({
          id: sr.id,
          label: sr.ticketNo ? sr.ticketNo : `SR #${sr.id}`,
        }));
        this.serviceRequestOptions.set([{ id: 0, label: 'None' }, ...list]);
      },
      error: () => {
        this.serviceRequestOptions.set([{ id: 0, label: 'None' }]);
      },
    });
  }

  private todayIso(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private resetForm(): void {
    this.validationError = '';
    if (this.log) {
      this.vehicleId = this.log.vehicleId;
      this.serviceRequestId = this.log.serviceRequestId ?? null;
      this.logType = this.log.logType || 'maintenance';
      this.cost = Number(this.log.cost ?? 0);
      this.logDate = this.log.logDate || this.todayIso();
      this.notes = this.log.notes || '';
      this.isActive = this.log.isActive ?? true;
    } else {
      this.vehicleId = null;
      this.serviceRequestId = null;
      this.logType = 'maintenance';
      this.cost = 0;
      this.logDate = this.todayIso();
      this.notes = '';
      this.isActive = true;
    }
  }

  submitForm(): void {
    if (this.saving) return;
    this.validationError = '';
    if (!this.vehicleId) {
      this.validationError = 'Please select a Vehicle.';
      return;
    }
    if (!this.logDate) {
      this.validationError = 'Log Date is required.';
      return;
    }
    if (Number(this.cost) < 0 || Number.isNaN(Number(this.cost))) {
      this.validationError = 'Cost must be a non-negative number.';
      return;
    }

    this.save.emit({
      vehicleId: Number(this.vehicleId),
      serviceRequestId: this.serviceRequestId ? Number(this.serviceRequestId) : null,
      logType: this.logType,
      cost: Number(this.cost || 0),
      logDate: this.logDate,
      notes: this.notes.trim() || null,
      isActive: this.isActive,
    });
  }
}
