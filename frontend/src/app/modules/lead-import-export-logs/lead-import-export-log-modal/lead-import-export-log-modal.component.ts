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
  LeadImportExportLog,
  LeadImportExportType,
  SaveLeadImportExportLogPayload,
} from '../../../models/lead-import-export-log.model';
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
  selector: 'app-lead-import-export-log-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="liel-modal-backdrop" (click)="close.emit()">
        <div class="liel-modal" (click)="$event.stopPropagation()">
          <div class="liel-modal-head">
            <h3>{{ log ? 'Edit Import / Export Log' : 'Add Import / Export Log' }}</h3>
            <button type="button" class="liel-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="liel-modal-body" (ngSubmit)="onSubmit()">
            <div class="liel-grid">
              <div class="liel-field">
                <span>Company *</span>
                <app-dropdown
                  [staticOptions]="companyOptions()"
                  placeholder="Select company"
                  [selectedItems]="selectedCompanyItems"
                  (selectionChange)="onCompanyChange($event)"
                />
              </div>

              <div class="liel-field">
                <span>Type *</span>
                <app-dropdown
                  [staticOptions]="typeOptions"
                  placeholder="Select type"
                  [selectedItems]="selectedTypeItems"
                  (selectionChange)="onTypeChange($event)"
                />
              </div>

              <label class="liel-field liel-full">
                <span>File URL</span>
                <input
                  type="text"
                  [(ngModel)]="fileUrl"
                  name="fileUrl"
                  placeholder="https://... or /uploads/..."
                  maxlength="500"
                />
              </label>

              <label class="liel-field">
                <span>Total Rows</span>
                <input
                  type="number"
                  [(ngModel)]="totalRows"
                  name="totalRows"
                  min="0"
                  placeholder="0"
                />
              </label>

              <label class="liel-field">
                <span>Duplicate Count</span>
                <input
                  type="number"
                  [(ngModel)]="duplicateCount"
                  name="duplicateCount"
                  min="0"
                  placeholder="0"
                />
              </label>

              <label class="liel-field">
                <span>Status</span>
                <input
                  type="text"
                  [(ngModel)]="status"
                  name="status"
                  placeholder="e.g. completed, failed"
                  maxlength="50"
                />
              </label>

              <label class="liel-field">
                <span>Created By (User ID)</span>
                <input
                  type="number"
                  [(ngModel)]="createdBy"
                  name="createdBy"
                  min="1"
                  placeholder="Auto from current user"
                />
              </label>
            </div>

            <label class="liel-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="liel-modal-actions">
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
                [label]="log ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .liel-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .liel-modal {
        width: 100%;
        max-width: 560px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .liel-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .liel-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .liel-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .liel-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .liel-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      .liel-full {
        grid-column: 1 / -1;
      }
      @media (max-width: 560px) {
        .liel-grid {
          grid-template-columns: 1fr;
        }
      }
      .liel-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .liel-field input[type='text'],
      .liel-field input[type='number'] {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .liel-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .liel-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class LeadImportExportLogModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);

  @Input() open = false;
  @Input() saving = false;
  @Input() log: LeadImportExportLog | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveLeadImportExportLogPayload>();

  readonly companyOptions = signal<SingleDropdownOption[]>([]);
  readonly typeOptions: SingleDropdownOption[] = [
    { id: 1, label: 'import' },
    { id: 2, label: 'export' },
  ];

  companyId: number | null = null;
  type: LeadImportExportType = 'import';
  fileUrl = '';
  totalRows = 0;
  duplicateCount = 0;
  status = '';
  createdBy: number | null = null;
  isActive = true;

  get selectedCompanyItems(): SingleDropdownOption[] {
    if (!this.companyId) return [];
    const found = this.companyOptions().find((o) => o.id === this.companyId);
    return found ? [found] : [{ id: this.companyId, label: `Company #${this.companyId}` }];
  }

  get selectedTypeItems(): SingleDropdownOption[] {
    return this.typeOptions.filter((t) => t.label === this.type);
  }

  ngOnInit(): void {
    this.api
      .get<{ data?: CompanyOptionRaw[] }>('/web/companies?limit=100')
      .subscribe({
        next: (res) => {
          const list = (res?.data ?? []).map((c) => ({
            id: Number(c.companyId),
            label: c.companyName || `Company #${c.companyId}`,
          }));
          this.companyOptions.set(list);
        },
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['log']) {
      if (this.log) {
        this.companyId = this.log.companyId;
        this.type = this.log.type;
        this.fileUrl = this.log.fileUrl || '';
        this.totalRows = Number(this.log.totalRows ?? 0);
        this.duplicateCount = Number(this.log.duplicateCount ?? 0);
        this.status = this.log.status || '';
        this.createdBy = this.log.createdBy ?? null;
        this.isActive = this.log.isActive;
      } else if (this.open) {
        this.companyId = null;
        this.type = 'import';
        this.fileUrl = '';
        this.totalRows = 0;
        this.duplicateCount = 0;
        this.status = '';
        this.createdBy = null;
        this.isActive = true;
      }
    }
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.companyId = items[0]?.id ?? null;
  }

  onTypeChange(items: SingleDropdownOption[]): void {
    this.type = (items[0]?.label as LeadImportExportType) || 'import';
  }

  onSubmit(): void {
    if (!this.companyId) return;

    this.save.emit({
      companyId: Number(this.companyId),
      type: this.type,
      fileUrl: this.fileUrl.trim(),
      totalRows: Number(this.totalRows || 0),
      duplicateCount: Number(this.duplicateCount || 0),
      status: this.status.trim(),
      ...(this.createdBy ? { createdBy: Number(this.createdBy) } : {}),
      isActive: this.isActive,
    });
  }
}
