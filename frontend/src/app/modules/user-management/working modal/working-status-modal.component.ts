import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { ManagedUser } from '../../../models/user-management.model';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';

@Component({
  selector: 'app-working-status-modal',
  standalone: true,
  imports: [CommonModule, DropdownComponent, ActionButtonComponent],
  templateUrl: './working-status-modal.component.html',
  styleUrl: './working-status-modal.component.scss',
})
export class WorkingStatusModalComponent implements OnChanges {
  @Input() user: ManagedUser | null = null;
  @Input() saving = false;

  @Output() closeModal = new EventEmitter<void>();
  @Output() saveStatus = new EventEmitter<number>();

  selectedStatusId: number | null = null;
  selectedItems: SingleDropdownOption[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['user']) {
      if (this.user?.workStatusId) {
        this.selectedStatusId = this.user.workStatusId;
        this.selectedItems = [
          {
            id: this.user.workStatusId,
            label:
              this.user.workStatusName && this.user.workStatusName !== '—'
                ? this.user.workStatusName
                : '',
          },
        ];
      } else {
        this.selectedStatusId = null;
        this.selectedItems = [];
      }
    }
  }

  onStatusSelectionChange(items: SingleDropdownOption[]): void {
    this.selectedItems = items;
    this.selectedStatusId = items[0]?.id ?? null;
  }

  onBackdropClick(): void {
    if (this.saving) {
      return;
    }
    this.closeModal.emit();
  }

  onSave(): void {
    if (!this.selectedStatusId || this.saving) {
      return;
    }
    this.saveStatus.emit(this.selectedStatusId);
  }
}
