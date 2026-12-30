import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ManagedUser,
  UserFormModel,
  UserRole,
} from '../../../models/user-management.model';
import { AlertService } from '../../../services/alert.service';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';

@Component({
  selector: 'app-user-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownComponent, ActionButtonComponent],
  templateUrl: './user-modal.component.html',
  styleUrl: './user-modal.component.scss',
})
export class UserModalComponent implements OnChanges {
  private readonly alertService = inject(AlertService);

  @Input() open = false;
  @Input() editingUserId: number | string | null = null;
  @Input() initialForm: UserFormModel | null = null;
  @Input() saving = false;
  @Input() availableTeamMembers: ManagedUser[] = [];

  @Output() closeModal = new EventEmitter<void>();
  @Output() saveUser = new EventEmitter<UserFormModel>();

  readonly formSubmitted = signal(false);
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);

  formModel: UserFormModel = this.createDefaultForm();
  selectedCompanyItems: SingleDropdownOption[] = [];
  selectedUserTypeItems: SingleDropdownOption[] = [];
  selectedDepartmentItems: SingleDropdownOption[] = [];
  selectedBranchItems: SingleDropdownOption[] = [];
  selectedRoleItems: SingleDropdownOption[] = [];
  selectedWorkStatusItems: SingleDropdownOption[] = [];

  private readonly emailRegex =
    /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open) {
      this.formSubmitted.set(false);
      this.showPassword.set(false);
      this.showConfirmPassword.set(false);
    }

    if ((changes['open'] || changes['initialForm']) && this.open && this.initialForm) {
      this.formModel = {
        ...this.initialForm,
        teamMembers: [...this.initialForm.teamMembers],
      };
      this.syncSelectedDropdowns();
    }
  }

  onCompanySelectionChange(items: SingleDropdownOption[]): void {
    this.selectedCompanyItems = items;
    this.formModel.companyName = items[0]?.label ?? '';
  }

  onUserTypeSelectionChange(items: SingleDropdownOption[]): void {
    this.selectedUserTypeItems = items;
    this.formModel.userTypeId = items[0]?.id ?? null;
    this.formModel.userTypeName = items[0]?.label ?? '';
  }

  onDepartmentSelectionChange(items: SingleDropdownOption[]): void {
    this.selectedDepartmentItems = items;
    this.formModel.department = items[0]?.label ?? '';
  }

  onBranchSelectionChange(items: SingleDropdownOption[]): void {
    this.selectedBranchItems = items;
    this.formModel.branch = items[0]?.label ?? '';
  }

  onRoleSelectionChange(items: SingleDropdownOption[]): void {
    this.selectedRoleItems = items;
    this.formModel.role = (items[0]?.label as UserRole) || '';
  }

  onWorkStatusSelectionChange(items: SingleDropdownOption[]): void {
    this.selectedWorkStatusItems = items;
    this.formModel.workStatusId = items[0]?.id ?? null;
    this.formModel.workStatusName = items[0]?.label ?? '';
  }

  formatTeamMemberMeta(member: ManagedUser): string {
    return [member.companyName, member.branch, member.department]
      .filter((v): v is string => Boolean(v && v !== '—'))
      .join(' - ');
  }

  isTeamMemberSelected(memberId: number | string): boolean {
    return this.formModel.teamMembers.includes(Number(memberId));
  }

  toggleTeamMember(memberId: number | string): void {
    const idNum = Number(memberId);
    if (!Number.isInteger(idNum)) {
      return;
    }
    if (this.formModel.teamMembers.includes(idNum)) {
      this.formModel.teamMembers = this.formModel.teamMembers.filter(
        (id) => id !== idNum
      );
    } else {
      this.formModel.teamMembers = [...this.formModel.teamMembers, idNum];
    }
  }

  isEmailInvalid(): boolean {
    const email = this.formModel.email.trim();
    if (!email) {
      return this.formSubmitted();
    }
    return !this.emailRegex.test(email);
  }

  isPasswordMissing(): boolean {
    return this.formSubmitted() && !this.formModel.password;
  }

  isPhoneMissing(): boolean {
    return this.formSubmitted() && !this.formModel.phone.trim();
  }

  isConfirmPasswordMismatch(): boolean {
    const pwd = this.formModel.password;
    const confirm = this.formModel.confirmPassword;
    if (!confirm && !this.formSubmitted()) {
      return false;
    }
    return pwd !== confirm;
  }

  toggleShowPassword(): void {
    this.showPassword.update((v) => !v);
  }

  toggleShowConfirmPassword(): void {
    this.showConfirmPassword.update((v) => !v);
  }

  onClose(): void {
    if (this.saving) {
      return;
    }
    this.closeModal.emit();
  }

  onPhoneInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const clean = input.value.replace(/[^0-9]/g, '').slice(0, 10);
    input.value = clean;
    this.formModel.phone = clean;
  }

  onSubmit(): void {
    if (this.saving) {
      return;
    }

    this.formSubmitted.set(true);

    const fullName = this.formModel.fullName.trim();
    const username = this.formModel.username.trim();
    const email = this.formModel.email.trim();
    const phone = this.formModel.phone.trim();
    const password = this.formModel.password;
    const confirmPassword = this.formModel.confirmPassword;

    if (!fullName || !username || !email || !phone) {
      void this.alertService.error('Full name, username, email, and phone number are required.');
      return;
    }

    if (!this.emailRegex.test(email)) {
      void this.alertService.error(
        'Please enter a valid email address (e.g. name@domain.com).'
      );
      return;
    }

    if (phone && !/^\d{10}$/.test(phone)) {
      void this.alertService.error('Phone number must be 10 digits.');
      return;
    }

    if (!password || !confirmPassword) {
      void this.alertService.error('Please enter and confirm the password.');
      return;
    }

    if (password !== confirmPassword) {
      void this.alertService.error('Password and Confirm Password must match.');
      return;
    }

    this.saveUser.emit({
      ...this.formModel,
      fullName,
      username,
      email,
      phone,
      companyName: this.formModel.companyName.trim(),
      department: this.formModel.department.trim(),
      branch: this.formModel.branch.trim(),
      teamMembers: [...this.formModel.teamMembers],
    });
  }

  private syncSelectedDropdowns(): void {
    this.selectedCompanyItems = this.toSelectedItems(this.formModel.companyName);
    this.selectedUserTypeItems = this.toSelectedItems(
      this.formModel.userTypeName,
      this.formModel.userTypeId
    );
    this.selectedDepartmentItems = this.toSelectedItems(this.formModel.department);
    this.selectedBranchItems = this.toSelectedItems(this.formModel.branch);
    this.selectedRoleItems = this.toSelectedItems(this.formModel.role);
    this.selectedWorkStatusItems = this.toSelectedItems(
      this.formModel.workStatusName,
      this.formModel.workStatusId
    );
  }

  private toSelectedItems(
    label?: string | null,
    id?: number | null
  ): SingleDropdownOption[] {
    const cleanLabel = (label || '').trim();
    if (!cleanLabel && !id) {
      return [];
    }
    return [{ id: id ?? 0, label: cleanLabel }];
  }

  private createDefaultForm(): UserFormModel {
    return {
      fullName: '',
      username: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      companyName: '',
      userTypeId: null,
      userTypeName: '',
      teamMembers: [],
      role: '',
      department: '',
      branch: '',
      status: 'Active',
      workStatusId: null,
      workStatusName: '',
    };
  }
}
