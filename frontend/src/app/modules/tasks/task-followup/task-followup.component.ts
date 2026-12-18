import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiService } from '../../../services/api.service';
import { AlertService } from '../../../services/alert.service';
import { DropdownComponent, SingleDropdownOption } from '../../../shared/components/dropdown/dropdown.component';

@Component({
  selector: 'app-task-followup',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent],
  template: `
    @if (open && task) {
      <div class="tf-backdrop" (click)="close.emit()">
        <div class="tf-modal" (click)="$event.stopPropagation()">
          <div class="tf-head">
            <div>
              <h3>Task Follow-up</h3>
              <p class="tf-sub">{{ task.taskTypeName || task.taskName }}@if (task.leadName || task.lead_name) { · {{ task.leadName || task.lead_name }} }</p>
            </div>
            <button type="button" class="tf-close" (click)="close.emit()">✕</button>
          </div>

          <form class="tf-body" (ngSubmit)="onSubmit()">
            <div class="tf-field">
              <label>Task Status <span class="req">*</span></label>
              <app-dropdown
                type="task_status"
                placeholder="-- Select Task Status --"
                [selectedItems]="selectedStatus"
                (selectionChange)="onStatusSelect($event)"
              />
            </div>

            <div class="tf-field">
              <label for="tf_next_date">Next Follow-up Date</label>
              <input
                id="tf_next_date"
                name="nextFollowupDate"
                type="date"
                [(ngModel)]="nextFollowupDate"
              />
            </div>

            <div class="tf-field">
              <label for="tf_remark">Remark</label>
              <textarea
                id="tf_remark"
                name="remark"
                rows="3"
                placeholder="Enter remark..."
                [(ngModel)]="remark"
              ></textarea>
            </div>

            <div class="tf-actions">
              <button type="button" class="tf-btn-cancel" [disabled]="saving()" (click)="close.emit()">
                Cancel
              </button>
              <button type="submit" class="tf-btn-save" [disabled]="saving()">
                {{ saving() ? 'Saving...' : 'Save Follow-up' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .tf-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
        padding: 16px;
      }
      .tf-modal {
        width: 100%;
        max-width: 760px;
        background: var(--color-surface, #ffffff);
        border: 1px solid var(--color-border, #e2e8f0);
        border-radius: 14px;
        padding: 24px;
        box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
      }
      .tf-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 16px;
      }
      .tf-head h3 {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
      }
      .tf-sub {
        margin: 4px 0 0;
        font-size: 0.85rem;
        color: var(--color-text-muted, #64748b);
      }
      .tf-close {
        border: none;
        background: transparent;
        font-size: 1rem;
        cursor: pointer;
        padding: 4px 8px;
      }
      .tf-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .tf-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .tf-field label {
        font-size: 0.85rem;
        font-weight: 600;
      }
      .req {
        color: #dc2626;
      }
      .tf-field input,
      .tf-field textarea {
        padding: 8px 12px;
        border: 1px solid var(--color-border, #dbe2ea);
        border-radius: 8px;
        font-size: 0.9rem;
      }
      .tf-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 8px;
      }
      .tf-btn-cancel {
        padding: 8px 16px;
        border-radius: 8px;
        border: 1px solid var(--color-border, #dbe2ea);
        background: #ffffff;
        cursor: pointer;
      }
      .tf-btn-save {
        padding: 8px 18px;
        border-radius: 8px;
        border: none;
        background: var(--primary-color, #2563eb);
        color: #ffffff;
        font-weight: 600;
        cursor: pointer;
      }
    `,
  ],
})
export class TaskFollowupComponent implements OnChanges {
  private readonly api = inject(ApiService);
  private readonly alertService = inject(AlertService);

  @Input() open = false;
  @Input() task: any = null;
  @Output() close = new EventEmitter<void>();
  @Output() saved = new EventEmitter<any>();

  readonly saving = signal(false);
  selectedStatus: SingleDropdownOption[] = [];
  nextFollowupDate = '';
  remark = '';

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['open'] || changes['task']) && this.open && this.task) {
      this.selectedStatus = this.task.taskStatusId
        ? [{ id: Number(this.task.taskStatusId), label: this.task.taskStatusName || 'Selected' }]
        : [];
      this.nextFollowupDate = this.task.nextFollowupDate
        ? String(this.task.nextFollowupDate).slice(0, 10)
        : '';
      this.remark = '';
    }
  }

  onStatusSelect(items: SingleDropdownOption[]): void {
    this.selectedStatus = items;
  }

  onSubmit(): void {
    if (!this.task?.taskId || this.selectedStatus.length === 0) {
      void this.alertService.warning('Validation', 'Please select a task status.');
      return;
    }

    this.saving.set(true);
    this.api
      .post<{ success: boolean; data: any }>(`/web/tasks/${this.task.taskId}/followup`, {
        taskStatusId: this.selectedStatus[0].id,
        taskStatusName: this.selectedStatus[0].label,
        nextFollowupDate: this.nextFollowupDate || null,
        remark: this.remark.trim(),
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          void this.alertService.success('Task follow-up saved.', 'Success');
          this.saved.emit(res.data);
          this.close.emit();
        },
        error: () => {
          // Handled by ApiService
        },
      });
  }
}

