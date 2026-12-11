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
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  BranchOption,
  DepartmentItem,
  SaveDepartmentPayload,
} from '../../../models/department.model';
import { AuthService } from '../../../services/auth.service';
import { UserManagementService } from '../../../services/user-management.service';
import {
  DropdownComponent,
  DropdownOption,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';

@Component({
  selector: 'app-add-department-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent, ActionButtonComponent],
  templateUrl: './add-department-modal.component.html',
  styles: [
    `
      .modal-card {
        background: var(--color-surface, #ffffff);
        border-radius: 16px;
        width: 100%;
        max-width: 540px;
        overflow: visible;
        box-shadow: 0 24px 48px -12px rgba(15, 23, 42, 0.25);
      }

      .modal-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 20px 24px 16px;
        background: transparent;
        color: var(--color-text, #0f172a);
        border-bottom: 1px solid var(--color-border, #e2e8f0);
      }

      .modal-header h2 {
        margin: 0;
        font-size: 18px;
        font-weight: 700;
        color: var(--color-text, #0f172a);
      }

      .modal-header p {
        margin: 4px 0 0;
        font-size: 12.5px;
        color: var(--color-text-muted, #64748b);
      }

      .modal-close {
        width: 32px;
        height: 32px;
        border-radius: 8px;
        border: 1px solid var(--color-border, #e2e8f0);
        background: var(--color-surface, #ffffff);
        color: var(--color-text-secondary, #475569);
        font-size: 18px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .modal-body {
        padding: 20px 24px 24px;
        overflow: visible;
      }
    `,
  ],
})
export class AddDepartmentModalComponent implements OnInit, OnChanges {
  private readonly userManagementService = inject(UserManagementService);
  private readonly authService = inject(AuthService);

  @Input() isOpen = false;
  @Input() department: DepartmentItem | null = null;
  @Input() branches: BranchOption[] = [];
  @Input() saving = false;

  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly saved = new EventEmitter<SaveDepartmentPayload>();

  companies: string[] = [];

  get branchOptions(): DropdownOption[] {
    return this.branches.map((b) => ({
      label: b.branchName,
      value: b.branchId,
    }));
  }
  branchId: number | null = null;
  companyName = '';
  departmentName = '';
  description = '';
  validationError = '';

  ngOnInit(): void {
    this.userManagementService.getLookups().subscribe({
      next: (res) => {
        this.companies = res?.data?.companies ?? [];
        if (!this.companyName) {
          this.companyName = this.authService.companyName() || this.companies[0] || '';
        }
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] || changes['department']) {
      if (this.isOpen) {
        this.companyName = this.authService.companyName() || this.companies[0] || '';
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
