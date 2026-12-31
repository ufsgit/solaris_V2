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
  JobCardPhoto,
  SaveJobCardPhotoPayload,
} from '../../../models/job-card-photo.model';
import { JobCardService } from '../../../services/job-card.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';

@Component({
  selector: 'app-job-card-photo-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent, ActionButtonComponent],
  template: `
    @if (open) {
      <div class="modal-backdrop" (click)="close.emit()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h3>{{ photo ? 'Edit Job Card Photo' : 'Add Job Card Photo' }}</h3>
              <p class="modal-subtitle">
                {{ photo ? 'Update the photo URL or linked job card' : 'Attach a photo URL to a job card' }}
              </p>
            </div>
            <button type="button" class="close-btn" (click)="close.emit()" aria-label="Close">✕</button>
          </div>

          <form (ngSubmit)="submitForm()" class="modal-body">
            <div class="form-grid">
              <div class="form-field full-width">
                <label>Job Card <span class="req">*</span></label>
                <app-dropdown
                  [staticOptions]="jobCardOptions()"
                  placeholder="Select job card"
                  [selectedItems]="selectedJobCardItems"
                  (selectionChange)="onJobCardChange($event)"
                />
              </div>

              <div class="form-field full-width">
                <label>Photo URL <span class="req">*</span></label>
                <input
                  type="url"
                  [(ngModel)]="photoUrl"
                  name="photoUrl"
                  placeholder="https://..."
                  maxlength="500"
                  required
                />
              </div>

              @if (photoUrl.trim()) {
                <div class="preview-box full-width">
                  <img [src]="photoUrl.trim()" alt="Job card photo preview" />
                </div>
              }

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
                [label]="photo ? 'Update Photo' : 'Add Photo'"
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
      max-width: 560px;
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
      grid-template-columns: 1fr;
      gap: 1rem;
    }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 0.375rem;
    }
    .form-field label {
      font-size: 0.8125rem;
      font-weight: 500;
    }
    .req {
      color: #ef4444;
    }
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
    .preview-box {
      border: 1px solid var(--border-subtle, #e2e8f0);
      border-radius: 10px;
      padding: 0.5rem;
      background: var(--color-surface-subtle, #ffffff);
      display: flex;
      justify-content: center;
      max-height: 180px;
      overflow: hidden;
    }
    .preview-box img {
      max-width: 100%;
      max-height: 160px;
      object-fit: contain;
      border-radius: 6px;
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
  `],
})
export class JobCardPhotoModalComponent implements OnInit, OnChanges {
  private readonly jobCardService = inject(JobCardService);

  @Input() open = false;
  @Input() photo: JobCardPhoto | null = null;
  @Input() saving = false;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<SaveJobCardPhotoPayload>();

  jobCardId: number | null = null;
  photoUrl = '';
  isActive = true;
  validationError = '';

  readonly jobCardOptions = signal<SingleDropdownOption[]>([]);

  get selectedJobCardItems(): SingleDropdownOption[] {
    if (!this.jobCardId) return [];
    return this.jobCardOptions().filter((o) => Number(o.id) === Number(this.jobCardId));
  }

  ngOnInit(): void {
    this.loadJobCards();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['photo'] || changes['open']) {
      this.resetForm();
    }
  }

  onJobCardChange(items: SingleDropdownOption[]): void {
    this.jobCardId = items?.[0] ? Number(items[0].id) : null;
  }

  private loadJobCards(): void {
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
  }

  private resetForm(): void {
    this.validationError = '';
    if (this.photo) {
      this.jobCardId = this.photo.jobCardId;
      this.photoUrl = this.photo.photoUrl || '';
      this.isActive = this.photo.isActive ?? true;
    } else {
      this.jobCardId = null;
      this.photoUrl = '';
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
    if (!this.photoUrl.trim()) {
      this.validationError = 'Photo URL is required.';
      return;
    }

    this.save.emit({
      jobCardId: Number(this.jobCardId),
      photoUrl: this.photoUrl.trim(),
      isActive: this.isActive,
    });
  }
}
