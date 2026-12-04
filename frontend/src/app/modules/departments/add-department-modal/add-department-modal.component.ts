import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  BranchOption,
  DepartmentItem,
  SaveDepartmentPayload,
} from '../../../models/department.model';

@Component({
  selector: 'app-add-department-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './add-department-modal.component.html',
})
export class AddDepartmentModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() department: DepartmentItem | null = null;
  @Input() branches: BranchOption[] = [];
  @Input() saving = false;

  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly saved = new EventEmitter<SaveDepartmentPayload>();

  branchId: number | null = null;
  departmentName = '';
  description = '';
  validationError = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] || changes['department']) {
      if (this.isOpen) {
        this.branchId = this.department?.branchId ?? null;
        this.departmentName = this.department?.departmentName || '';
        this.description = this.department?.description || '';
        this.validationError = '';
      }
    }
  }

  onClose(): void {
    if (this.saving) return;
    this.closed.emit();
  }

  onSubmit(): void {
    const trimmedName = this.departmentName.trim();
    if (!trimmedName) {
      this.validationError = 'Department Name is required.';
      return;
    }
    this.validationError = '';
    this.saved.emit({
      branchId: this.branchId ? Number(this.branchId) : null,
      departmentName: trimmedName,
      description: this.description.trim(),
    });
  }
}
