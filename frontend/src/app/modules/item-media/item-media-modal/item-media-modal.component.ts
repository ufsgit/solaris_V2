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
  ItemMedia,
  ItemMediaType,
  SaveItemMediaPayload,
} from '../../../models/item-media.model';
import { ApiService } from '../../../services/api.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

interface ItemOptionRaw {
  id: number;
  name: string;
  sku?: string;
}

@Component({
  selector: 'app-item-media-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent, ActionButtonComponent],
  template: `
    @if (open) {
      <div class="modal-backdrop" (click)="close.emit()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h3>{{ media ? 'Edit Item Media' : 'Add Item Media' }}</h3>
              <p class="modal-subtitle">
                {{ media ? 'Update item image or document details' : 'Attach an image or document URL to an item' }}
              </p>
            </div>
            <button type="button" class="close-btn" (click)="close.emit()" aria-label="Close">✕</button>
          </div>

          <form (ngSubmit)="submitForm()" class="modal-body">
            <div class="form-grid">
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
                <label>Media Type <span class="req">*</span></label>
                <app-dropdown
                  [staticOptions]="mediaTypeOptions"
                  placeholder="Select media type"
                  [selectedItems]="selectedMediaTypeItems"
                  (selectionChange)="onMediaTypeChange($event)"
                />
              </div>

              <div class="form-field full-width">
                <label>File URL <span class="req">*</span></label>
                <input
                  type="url"
                  [(ngModel)]="fileUrl"
                  name="fileUrl"
                  placeholder="https://..."
                  maxlength="500"
                  required
                />
              </div>

              @if (mediaType === 'image' && fileUrl.trim()) {
                <div class="preview-box full-width">
                  <img [src]="fileUrl.trim()" alt="Item media preview" />
                </div>
              }

              <div class="form-field">
                <label>Sort Order</label>
                <input
                  type="number"
                  step="1"
                  [(ngModel)]="sortOrder"
                  name="sortOrder"
                  placeholder="0"
                />
              </div>

              <div class="form-field checkbox-row">
                <label class="checkbox-label">
                  <input type="checkbox" [(ngModel)]="isPrimary" name="isPrimary" />
                  <span>Primary</span>
                </label>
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
                [label]="media ? 'Update Media' : 'Add Media'"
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
    .form-field input[type='url'],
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
    .preview-box {
      border: 1px solid var(--border-subtle, #e2e8f0);
      border-radius: 10px;
      padding: 0.5rem;
      background: var(--color-surface-subtle, #ffffff);
      display: flex;
      justify-content: center;
      max-height: 160px;
      overflow: hidden;
    }
    .preview-box img {
      max-width: 100%;
      max-height: 140px;
      object-fit: contain;
      border-radius: 6px;
    }
    .checkbox-row {
      flex-direction: row;
      align-items: center;
      gap: 1.25rem;
      padding-top: 1.25rem;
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
        padding-top: 0;
      }
    }
  `],
})
export class ItemMediaModalComponent implements OnInit, OnChanges {
  private readonly api = inject(ApiService);

  @Input() open = false;
  @Input() media: ItemMedia | null = null;
  @Input() saving = false;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveItemMediaPayload>();

  itemId: number | null = null;
  mediaType: ItemMediaType = 'image';
  fileUrl = '';
  isPrimary = false;
  sortOrder = 0;
  isActive = true;
  validationError = '';

  readonly itemOptions = signal<SingleDropdownOption[]>([]);
  readonly mediaTypeOptions: SingleDropdownOption[] = [
    { id: 1, label: 'image' },
    { id: 2, label: 'doc' },
  ];

  get selectedItemItems(): SingleDropdownOption[] {
    if (!this.itemId) return [];
    return this.itemOptions().filter((o) => Number(o.id) === Number(this.itemId));
  }

  get selectedMediaTypeItems(): SingleDropdownOption[] {
    return this.mediaTypeOptions.filter((o) => o.label === this.mediaType);
  }

  ngOnInit(): void {
    this.loadItems();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['media'] || changes['open']) {
      this.resetForm();
    }
  }

  onItemChange(items: SingleDropdownOption[]): void {
    this.itemId = items?.[0] ? Number(items[0].id) : null;
  }

  onMediaTypeChange(items: SingleDropdownOption[]): void {
    this.mediaType = (items?.[0]?.label as ItemMediaType) || 'image';
  }

  private loadItems(): void {
    this.api.get<{ data?: ItemOptionRaw[] }>('/web/items?limit=100').subscribe({
      next: (res) => {
        this.itemOptions.set(
          (res?.data || []).map((item) => ({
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
    if (this.media) {
      this.itemId = this.media.itemId;
      this.mediaType = this.media.mediaType || 'image';
      this.fileUrl = this.media.fileUrl || '';
      this.isPrimary = Boolean(this.media.isPrimary);
      this.sortOrder = Number(this.media.sortOrder ?? 0);
      this.isActive = this.media.isActive ?? true;
    } else {
      this.itemId = null;
      this.mediaType = 'image';
      this.fileUrl = '';
      this.isPrimary = false;
      this.sortOrder = 0;
      this.isActive = true;
    }
  }

  submitForm(): void {
    if (this.saving) return;
    this.validationError = '';
    if (!this.itemId) {
      this.validationError = 'Please select an Item.';
      return;
    }
    if (!this.fileUrl.trim()) {
      this.validationError = 'File URL is required.';
      return;
    }

    this.save.emit({
      itemId: Number(this.itemId),
      mediaType: this.mediaType,
      fileUrl: this.fileUrl.trim(),
      isPrimary: this.isPrimary,
      sortOrder: Number(this.sortOrder || 0),
      isActive: this.isActive,
    });
  }
}
