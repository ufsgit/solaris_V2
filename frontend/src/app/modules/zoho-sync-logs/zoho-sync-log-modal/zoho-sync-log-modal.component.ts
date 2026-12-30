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
  SaveZohoSyncLogPayload,
  ZohoSyncLog,
  ZohoSyncStatus,
} from '../../../models/zoho-sync-log.model';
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

@Component({
  selector: 'app-zoho-sync-log-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent, ActionButtonComponent],
  template: `
    @if (open) {
      <div class="modal-backdrop" (click)="close.emit()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h3>{{ syncLog ? 'Edit Zoho Sync Log' : 'Add Zoho Sync Log' }}</h3>
              <p class="modal-subtitle">
                {{ syncLog ? 'Update Zoho entity sync mapping and status' : 'Create a Zoho sync tracking entry for a local record' }}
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
                <label>Sync Status</label>
                <app-dropdown
                  [staticOptions]="syncStatusOptions"
                  placeholder="Select sync status"
                  [selectedItems]="selectedSyncStatusItems"
                  (selectionChange)="onSyncStatusChange($event)"
                />
              </div>

              <div class="form-field">
                <label>Entity Type <span class="req">*</span></label>
                <input
                  type="text"
                  [(ngModel)]="entityType"
                  name="entityType"
                  placeholder="e.g. customer, invoice, item"
                  maxlength="50"
                  required
                />
              </div>

              <div class="form-field">
                <label>Local ID <span class="req">*</span></label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  [(ngModel)]="localId"
                  name="localId"
                  placeholder="e.g. 101"
                  required
                />
              </div>

              <div class="form-field full-width">
                <label>Zoho ID</label>
                <input
                  type="text"
                  [(ngModel)]="zohoId"
                  name="zohoId"
                  placeholder="e.g. 48291000000123456"
                  maxlength="100"
                />
              </div>

              <div class="form-field full-width">
                <label>Error Message</label>
                <textarea
                  rows="3"
                  [(ngModel)]="errorMessage"
                  name="errorMessage"
                  placeholder="Optional error details if sync failed..."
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
                [label]="syncLog ? 'Update Sync Log' : 'Add Sync Log'"
                [fullWidth]="false"
                [loading]="saving"
                (pressed)="submitForm()"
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
export class ZohoSyncLogModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);

  @Input() open = false;
  @Input() syncLog: ZohoSyncLog | null = null;
  @Input() saving = false;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveZohoSyncLogPayload>();

  companyId: number | null = null;
  entityType = '';
  localId: number | null = null;
  zohoId = '';
  syncStatus: ZohoSyncStatus = 'PENDING';
  errorMessage = '';
  isActive = true;
  validationError = '';

  readonly companyOptions = signal<SingleDropdownOption[]>([]);
  readonly syncStatusOptions: SingleDropdownOption[] = [
    { id: 1, label: 'PENDING' },
    { id: 2, label: 'IN_PROGRESS' },
    { id: 3, label: 'SYNCED' },
    { id: 4, label: 'FAILED' },
  ];

  get selectedCompanyItems(): SingleDropdownOption[] {
    if (!this.companyId) return [];
    return this.companyOptions().filter((o) => Number(o.id) === Number(this.companyId));
  }

  get selectedSyncStatusItems(): SingleDropdownOption[] {
    return this.syncStatusOptions.filter((o) => o.label === this.syncStatus);
  }

  ngOnInit(): void {
    this.loadCompanies();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['syncLog'] || changes['open']) {
      this.resetForm();
    }
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.companyId = items?.[0] ? Number(items[0].id) : null;
  }

  onSyncStatusChange(items: SingleDropdownOption[]): void {
    this.syncStatus = (items?.[0]?.label as ZohoSyncStatus) || 'PENDING';
  }

  private loadCompanies(): void {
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
  }

  private resetForm(): void {
    this.validationError = '';
    if (this.syncLog) {
      this.companyId = this.syncLog.companyId;
      this.entityType = this.syncLog.entityType || '';
      this.localId = this.syncLog.localId;
      this.zohoId = this.syncLog.zohoId || '';
      this.syncStatus = this.syncLog.syncStatus || 'PENDING';
      this.errorMessage = this.syncLog.errorMessage || '';
      this.isActive = this.syncLog.isActive ?? true;
    } else {
      this.companyId = null;
      this.entityType = '';
      this.localId = null;
      this.zohoId = '';
      this.syncStatus = 'PENDING';
      this.errorMessage = '';
      this.isActive = true;
    }
  }

  submitForm(): void {
    this.validationError = '';
    if (!this.companyId) {
      this.validationError = 'Please select a Company.';
      return;
    }
    if (!this.entityType.trim()) {
      this.validationError = 'Entity Type is required.';
      return;
    }
    if (!this.localId || Number(this.localId) <= 0) {
      this.validationError = 'Valid Local ID is required.';
      return;
    }

    this.save.emit({
      companyId: Number(this.companyId),
      entityType: this.entityType.trim(),
      localId: Number(this.localId),
      zohoId: this.zohoId.trim() || null,
      syncStatus: this.syncStatus,
      errorMessage: this.errorMessage.trim() || null,
      isActive: this.isActive,
    });
  }
}
