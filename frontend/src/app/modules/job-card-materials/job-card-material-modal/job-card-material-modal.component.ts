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
  JobCardMaterial,
  SaveJobCardMaterialPayload,
} from '../../../models/job-card-material.model';
import { ApiService } from '../../../services/api.service';
import { JobCardService } from '../../../services/job-card.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

interface ItemOptionRaw {
  id: number;
  name: string;
  sku?: string;
  sellingPrice?: number | string;
}

@Component({
  selector: 'app-job-card-material-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent, ActionButtonComponent],
  template: `
    @if (open) {
      <div class="modal-backdrop" (click)="close.emit()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h3>{{ material ? 'Edit Job Card Material' : 'Add Job Card Material' }}</h3>
              <p class="modal-subtitle">
                {{ material ? 'Update material quantity or unit price used on the job card' : 'Record an item consumed on a job card' }}
              </p>
            </div>
            <button type="button" class="close-btn" (click)="close.emit()" aria-label="Close">✕</button>
          </div>

          <form (ngSubmit)="submitForm()" class="modal-body">
            <div class="form-grid">
              <div class="form-field">
                <label>Job Card <span class="req">*</span></label>
                <app-dropdown
                  [staticOptions]="jobCardOptions()"
                  placeholder="Select job card"
                  [selectedItems]="selectedJobCardItems"
                  (selectionChange)="onJobCardChange($event)"
                />
              </div>

              <div class="form-field">
                <label>Item <span class="req">*</span></label>
                <app-dropdown
                  [staticOptions]="itemOptions()"
                  placeholder="Select item"
                  [selectedItems]="selectedItemItems"
                  (selectionChange)="onItemChange($event)"
                />
              </div>

              <div class="form-field">
                <label>Qty Used <span class="req">*</span></label>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  [(ngModel)]="qtyUsed"
                  name="qtyUsed"
                  placeholder="0.000"
                  required
                />
              </div>

              <div class="form-field">
                <label>Unit Price <span class="req">*</span></label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  [(ngModel)]="unitPrice"
                  name="unitPrice"
                  placeholder="0.00"
                  required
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
                [label]="material ? 'Update Material' : 'Add Material'"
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
      max-width: 580px;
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
    .form-field input[type='number'] {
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
export class JobCardMaterialModalComponent implements OnInit, OnChanges {
  private readonly jobCardService = inject(JobCardService);
  private readonly api = inject(ApiService);

  @Input() open = false;
  @Input() material: JobCardMaterial | null = null;
  @Input() saving = false;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveJobCardMaterialPayload>();

  jobCardId: number | null = null;
  itemId: number | null = null;
  qtyUsed = 1;
  unitPrice = 0;
  isActive = true;
  validationError = '';

  readonly jobCardOptions = signal<SingleDropdownOption[]>([]);
  readonly itemOptions = signal<SingleDropdownOption[]>([]);
  private itemPriceMap = new Map<number, number>();

  get selectedJobCardItems(): SingleDropdownOption[] {
    if (!this.jobCardId) return [];
    return this.jobCardOptions().filter((o) => Number(o.id) === Number(this.jobCardId));
  }

  get selectedItemItems(): SingleDropdownOption[] {
    if (!this.itemId) return [];
    return this.itemOptions().filter((o) => Number(o.id) === Number(this.itemId));
  }

  ngOnInit(): void {
    this.loadDropdowns();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['material'] || changes['open']) {
      this.resetForm();
    }
  }

  onJobCardChange(items: SingleDropdownOption[]): void {
    this.jobCardId = items?.[0] ? Number(items[0].id) : null;
  }

  onItemChange(items: SingleDropdownOption[]): void {
    const selectedId = items?.[0] ? Number(items[0].id) : null;
    this.itemId = selectedId;
    if (selectedId && !this.material && Number(this.unitPrice) === 0) {
      const defaultPrice = this.itemPriceMap.get(selectedId);
      if (defaultPrice !== undefined) {
        this.unitPrice = defaultPrice;
      }
    }
  }

  private loadDropdowns(): void {
    this.jobCardService.getJobCards({ limit: 100 }).subscribe({
      next: (res) => {
        this.jobCardOptions.set(
          (res?.data || []).map((jc) => ({
            id: jc.id,
            label: jc.jobCardNo ? jc.jobCardNo : `JC #${jc.id}`,
          }))
        );
      },
      error: () => {
        this.jobCardOptions.set([]);
      },
    });

    this.api.get<{ data?: ItemOptionRaw[] }>('/web/items?limit=100').subscribe({
      next: (res) => {
        const items = res?.data || [];
        this.itemPriceMap.clear();
        items.forEach((item) => {
          const price = Number(item.sellingPrice ?? 0);
          if (!Number.isNaN(price)) {
            this.itemPriceMap.set(item.id, price);
          }
        });
        this.itemOptions.set(
          items.map((item) => ({
            id: item.id,
            label: item.sku ? `${item.name} (${item.sku})` : item.name,
          }))
        );
      },
      error: () => {
        this.itemOptions.set([]);
      },
    });
  }

  private resetForm(): void {
    this.validationError = '';
    if (this.material) {
      this.jobCardId = this.material.jobCardId;
      this.itemId = this.material.itemId;
      this.qtyUsed = Number(this.material.qtyUsed ?? 0);
      this.unitPrice = Number(this.material.unitPrice ?? 0);
      this.isActive = this.material.isActive ?? true;
    } else {
      this.jobCardId = null;
      this.itemId = null;
      this.qtyUsed = 1;
      this.unitPrice = 0;
      this.isActive = true;
    }
  }

  submitForm(): void {
    if (this.saving) return;
    this.validationError = '';
    if (!this.jobCardId) {
      this.validationError = 'Please select a Job Card.';
      return;
    }
    if (!this.itemId) {
      this.validationError = 'Please select an Item.';
      return;
    }
    if (Number(this.qtyUsed) < 0 || Number.isNaN(Number(this.qtyUsed))) {
      this.validationError = 'Qty Used must be a non-negative number.';
      return;
    }
    if (Number(this.unitPrice) < 0 || Number.isNaN(Number(this.unitPrice))) {
      this.validationError = 'Unit Price must be a non-negative number.';
      return;
    }

    this.save.emit({
      jobCardId: Number(this.jobCardId),
      itemId: Number(this.itemId),
      qtyUsed: Number(this.qtyUsed),
      unitPrice: Number(this.unitPrice),
      isActive: this.isActive,
    });
  }
}
