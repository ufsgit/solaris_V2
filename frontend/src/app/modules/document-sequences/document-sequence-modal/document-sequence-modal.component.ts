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
  DocumentSequence,
  SaveDocumentSequencePayload,
} from '../../../models/document-sequence.model';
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
  selector: 'app-document-sequence-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ActionButtonComponent, DropdownComponent],
  template: `
    @if (open) {
      <div class="ds-modal-backdrop" (click)="close.emit()">
        <div class="ds-modal" (click)="$event.stopPropagation()">
          <div class="ds-modal-head">
            <h3>{{ documentSequence ? 'Edit Document Sequence' : 'Add Document Sequence' }}</h3>
            <button type="button" class="ds-close-btn" (click)="close.emit()">✕</button>
          </div>

          <form class="ds-modal-body" (ngSubmit)="onSubmit()">
            <div class="ds-field">
              <span>Company *</span>
              <app-dropdown
                [staticOptions]="companyOptions()"
                placeholder="Select company"
                [selectedItems]="selectedCompanyItems"
                (selectionChange)="onCompanyChange($event)"
              />
            </div>

            <div class="ds-grid">
              <label class="ds-field">
                <span>Document Type *</span>
                <input
                  type="text"
                  [(ngModel)]="docType"
                  name="docType"
                  placeholder="e.g. PO, INV, GRN, DN"
                  maxlength="50"
                  required
                />
              </label>

              <label class="ds-field">
                <span>FY Code *</span>
                <input
                  type="text"
                  [(ngModel)]="fyCode"
                  name="fyCode"
                  placeholder="e.g. 2026-27"
                  maxlength="20"
                  required
                />
              </label>

              <label class="ds-field">
                <span>Prefix</span>
                <input
                  type="text"
                  [(ngModel)]="prefix"
                  name="prefix"
                  placeholder="e.g. PO-"
                  maxlength="20"
                />
              </label>

              <label class="ds-field">
                <span>Next Number *</span>
                <input
                  type="number"
                  [(ngModel)]="nextNumber"
                  name="nextNumber"
                  min="1"
                  step="1"
                  placeholder="1"
                  required
                />
              </label>
            </div>

            <label class="ds-check">
              <input type="checkbox" [(ngModel)]="isActive" name="isActive" />
              Active
            </label>

            <div class="ds-modal-actions">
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
                [label]="documentSequence ? 'Update' : 'Save'"
              ></app-action-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .ds-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        padding: 16px;
      }
      .ds-modal {
        width: 100%;
        max-width: 540px;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .ds-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .ds-modal-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .ds-close-btn {
        border: none;
        background: transparent;
        font-size: 1.1rem;
        cursor: pointer;
        color: inherit;
        padding: 4px 8px;
      }
      .ds-modal-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .ds-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 560px) {
        .ds-grid {
          grid-template-columns: 1fr;
        }
      }
      .ds-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .ds-field input[type='text'],
      .ds-field input[type='number'] {
        padding: 9px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--color-surface-subtle, #ffffff);
        color: inherit;
        font-size: 0.9rem;
      }
      .ds-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 500;
        cursor: pointer;
      }
      .ds-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }
    `,
  ],
})
export class DocumentSequenceModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);

  @Input() open = false;
  @Input() saving = false;
  @Input() documentSequence: DocumentSequence | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveDocumentSequencePayload>();

  readonly companyOptions = signal<SingleDropdownOption[]>([]);

  companyId: number | null = null;
  docType = '';
  prefix = '';
  nextNumber = 1;
  fyCode = '';
  isActive = true;

  get selectedCompanyItems(): SingleDropdownOption[] {
    if (!this.companyId) return [];
    const found = this.companyOptions().find((o) => o.id === this.companyId);
    return found ? [found] : [{ id: this.companyId, label: `Company #${this.companyId}` }];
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
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['documentSequence']) {
      if (this.documentSequence) {
        this.companyId = this.documentSequence.companyId;
        this.docType = this.documentSequence.docType;
        this.prefix = this.documentSequence.prefix ?? '';
        this.nextNumber = Number(this.documentSequence.nextNumber ?? 1);
        this.fyCode = this.documentSequence.fyCode;
        this.isActive = this.documentSequence.isActive;
      } else if (this.open) {
        this.companyId = null;
        this.docType = '';
        this.prefix = '';
        this.nextNumber = 1;
        this.fyCode = '';
        this.isActive = true;
      }
    }
  }

  onCompanyChange(items: SingleDropdownOption[]): void {
    this.companyId = items[0]?.id ?? null;
  }

  onSubmit(): void {
    const trimmedDocType = this.docType.trim();
    const trimmedFyCode = this.fyCode.trim();
    if (!this.companyId || !trimmedDocType || !trimmedFyCode) return;

    const companyName =
      this.companyOptions().find((c) => Number(c.id) === Number(this.companyId))?.label ?? null;

    this.save.emit({
      companyId: Number(this.companyId),
      companyName,
      docType: trimmedDocType,
      prefix: this.prefix.trim(),
      nextNumber: Math.max(1, Math.floor(Number(this.nextNumber || 1))),
      fyCode: trimmedFyCode,
      isActive: this.isActive,
    });
  }
}
