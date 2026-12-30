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
import { AuditLog, SaveAuditLogPayload } from '../../../models/audit-log.model';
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
  selector: 'app-audit-log-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="al-modal-backdrop" (click)="close.emit()">
        <div class="al-modal" (click)="$event.stopPropagation()">
          <div class="al-modal-head">
            <h3>{{ auditLog ? 'Edit Audit Log' : 'Add Audit Log' }}</h3>
            <button type="button" class="al-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="al-modal-body" (ngSubmit)="onSubmit()">
            <div class="al-grid">
              <div class="al-field">
                <span>Company *</span>
                <app-dropdown
                  [staticOptions]="companyOptions()"
                  placeholder="Select company"
                  [selectedItems]="selectedCompanyItems"
                  (selectionChange)="onCompanyChange($event)"
                />
              </div>

              <div class="al-field">
                <span>User (Optional)</span>
                <app-dropdown
                  [staticOptions]="userOptions()"
                  placeholder="Select user"
                  [selectedItems]="selectedUserItems"
                  (selectionChange)="onUserChange($event)"
                />
              </div>

              <label class="al-field">
                <span>Entity Type *</span>
                <input
                  type="text"
                  [(ngModel)]="entityType"
                  name="entityType"
                  placeholder="e.g. purchase_orders, items"
                  maxlength="100"
                  required
                />
              </label>

              <label class="al-field">
                <span>Entity ID *</span>
                <input
                  type="number"
                  [(ngModel)]="entityId"
                  name="entityId"
                  min="1"
                  step="1"
                  placeholder="Record ID"
                  required
                />
              </label>

              <label class="al-field al-full">
                <span>Action *</span>
                <input
                  type="text"
                  [(ngModel)]="action"
                  name="action"
                  placeholder="e.g. CREATE, UPDATE, DELETE"
                  maxlength="50"
                  required
                />
              </label>

              <label class="al-field al-full">
                <span>Old Data (JSON)</span>
                <textarea
                  [(ngModel)]="oldDataText"
                  name="oldDataText"
                  rows="3"
                  placeholder='{"status": "DRAFT"}'
                ></textarea>
              </label>

              <label class="al-field al-full">
                <span>New Data (JSON)</span>
                <textarea
                  [(ngModel)]="newDataText"
                  name="newDataText"
                  rows="3"
                  placeholder='{"status": "APPROVED"}'
                ></textarea>
              </label>
            </div>

            <label class="al-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="al-modal-actions">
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
                [label]="auditLog ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .al-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .al-modal {
        width: 100%;
        max-width: 600px;
        max-height: 90vh;
        overflow-y: auto;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .al-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .al-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .al-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .al-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .al-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      .al-full {
        grid-column: 1 / -1;
      }
      @media (max-width: 560px) {
        .al-grid {
          grid-template-columns: 1fr;
        }
      }
      .al-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .al-field input[type='text'],
      .al-field input[type='number'],
      .al-field textarea {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
        font-family: inherit;
      }
      .al-field textarea {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 0.82rem;
      }
      .al-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .al-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class AuditLogModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);

  @Input() open = false;
  @Input() saving = false;
  @Input() auditLog: AuditLog | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveAuditLogPayload>();

  readonly companyOptions = signal<SingleDropdownOption[]>([]);
  readonly userOptions = signal<SingleDropdownOption[]>([{ id: 0, label: 'None' }]);

  companyId: number | null = null;
  userId: number | null = null;
  entityType = '';
  entityId: number | null = null;
  action = '';
  oldDataText = '';
  newDataText = '';
  isActive = true;

  get selectedCompanyItems(): SingleDropdownOption[] {
    if (!this.companyId) return [];
    const found = this.companyOptions().find((o) => o.id === this.companyId);
    return found ? [found] : [{ id: this.companyId, label: `Company #${this.companyId}` }];
  }

  get selectedUserItems(): SingleDropdownOption[] {
    if (!this.userId) return [this.userOptions()[0]];
    const found = this.userOptions().find((o) => o.id === this.userId);
    return found ? [found] : [{ id: this.userId, label: `User #${this.userId}` }];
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

    this.api.get<{ data?: UserOptionRaw[] }>('/web/users?limit=100').subscribe({
      next: (res) => {
        const list = (res?.data ?? []).map((u) => ({
          id: Number(u.id),
          label: u.fullName || u.username || `User #${u.id}`,
        }));
        this.userOptions.set([{ id: 0, label: 'None' }, ...list]);
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['auditLog']) {
      if (this.auditLog) {
        this.companyId = this.auditLog.companyId;
        this.userId = this.auditLog.userId ?? null;
        this.entityType = this.auditLog.entityType;
        this.entityId = this.auditLog.entityId;
        this.action = this.auditLog.action;
        this.oldDataText = this.auditLog.oldDataJson
          ? JSON.stringify(this.auditLog.oldDataJson, null, 2)
          : '';
        this.newDataText = this.auditLog.newDataJson
          ? JSON.stringify(this.auditLog.newDataJson, null, 2)
          : '';
        this.isActive = this.auditLog.isActive;
      } else if (this.open) {
        this.companyId = null;
        this.userId = null;
        this.entityType = '';
        this.entityId = null;
        this.action = '';
        this.oldDataText = '';
        this.newDataText = '';
        this.isActive = true;
      }
    }
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.companyId = items[0]?.id ?? null;
  }

  onUserChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.userId = id > 0 ? id : null;
  }

  onSubmit(): void {
    const trimmedEntityType = this.entityType.trim();
    const trimmedAction = this.action.trim();
    if (!this.companyId || !trimmedEntityType || !this.entityId || !trimmedAction) return;

    const companyName =
      this.companyOptions().find((c) => Number(c.id) === Number(this.companyId))?.label ?? null;
    const userName = this.userId
      ? (this.userOptions().find((u) => Number(u.id) === Number(this.userId))?.label ?? null)
      : null;

    this.save.emit({
      companyId: Number(this.companyId),
      companyName,
      userId: this.userId,
      userName,
      entityType: trimmedEntityType,
      entityId: Number(this.entityId),
      action: trimmedAction,
      oldDataJson: this.oldDataText.trim() || null,
      newDataJson: this.newDataText.trim() || null,
      isActive: this.isActive,
    });
  }
}
