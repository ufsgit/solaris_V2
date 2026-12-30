import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AlertService } from '../../../services/alert.service';
import { DatePickerComponent } from '../../../shared/components/date-picker/date-picker.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../../shared/components/dropdown/dropdown.component';
import { Lead } from '../lead.model';
import { LeadService } from '../lead.service';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';

@Component({
  selector: 'app-follow-up-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePickerComponent, DropdownComponent, ActionButtonComponent],
  templateUrl: './follow-up-modal.component.html',
  styleUrl: './follow-up-modal.component.scss',
})
export class FollowUpModalComponent implements OnChanges {
  private readonly leadService = inject(LeadService);
  private readonly alertService = inject(AlertService);
  private readonly router = inject(Router);

  @Input() isOpen = false;
  @Input() lead: Lead | null = null;

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<Lead>();

  readonly statusOptions = this.leadService.statusOptions;
  readonly branchOptions = this.leadService.branchOptions;
  readonly departmentOptions = this.leadService.departmentOptions;
  readonly assigneeOptions = this.leadService.assigneeOptions;

  readonly saving = signal(false);

  statusName = '';
  followUpDate = '';
  createdDateMin = '';
  branchName = '';
  departmentName = '';
  employeeName = '';
  remark = '';

  selectedStatusItems: SingleDropdownOption[] = [];
  selectedBranchItems: SingleDropdownOption[] = [];
  selectedDepartmentItems: SingleDropdownOption[] = [];
  selectedEmployeeItems: SingleDropdownOption[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['lead'] || changes['isOpen']) && this.isOpen && this.lead) {
      this.populateFromLead(this.lead);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen && !this.saving()) {
      this.onClose();
    }
  }

  private populateFromLead(lead: Lead): void {
    this.statusName = lead.statusName || '';
    this.followUpDate = this.extractDateValue(lead.followUpDate);
    this.createdDateMin = this.extractCreatedDateMin(lead);
    this.branchName = lead.branchName || '';
    this.departmentName = lead.departmentName || '';
    this.employeeName = lead.assignedToName || lead.assignedTo || '';
    this.remark = lead.lossReason || '';

    this.selectedStatusItems = this.statusName ? [{ id: 0, label: this.statusName }] : [];
    this.selectedBranchItems = this.branchName ? [{ id: 0, label: this.branchName }] : [];
    this.selectedDepartmentItems = this.departmentName ? [{ id: 0, label: this.departmentName }] : [];
    this.selectedEmployeeItems = this.employeeName ? [{ id: 0, label: this.employeeName }] : [];
  }

  onStatusSelect(items: SingleDropdownOption[]): void {
    this.selectedStatusItems = items;
    this.statusName = items[0]?.label ?? '';
  }

  onBranchSelect(items: SingleDropdownOption[]): void {
    this.selectedBranchItems = items;
    this.branchName = items[0]?.label ?? '';
  }

  onDepartmentSelect(items: SingleDropdownOption[]): void {
    this.selectedDepartmentItems = items;
    this.departmentName = items[0]?.label ?? '';
  }

  onEmployeeSelect(items: SingleDropdownOption[]): void {
    this.selectedEmployeeItems = items;
    this.employeeName = items[0]?.label ?? '';
  }

  private extractDateValue(raw: string): string {
    if (raw && raw.length >= 10) {
      return raw.slice(0, 10);
    }
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }

  private extractCreatedDateMin(lead: Lead): string {
    const raw = lead.createdAt || lead.dateAdded;
    if (!raw) return '';
    const dt = new Date(raw);
    if (!Number.isNaN(dt.getTime())) {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
    }
    return typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : '';
  }

  onBackdropClick(): void {
    if (!this.saving()) {
      this.onClose();
    }
  }

  onClose(): void {
    this.closed.emit();
  }

  onViewProfile(): void {
    if (!this.lead) return;
    const targetId = this.lead.id;
    this.closed.emit();
    void this.router.navigate(['/leads', targetId]);
  }

  onSave(): void {
    if (!this.lead || this.saving()) return;

    if (this.followUpDate && this.createdDateMin && this.followUpDate < this.createdDateMin) {
      void this.alertService.warning(
        'Validation',
        'Follow-up date cannot be before the lead created date.'
      );
      return;
    }

    const current = this.lead;
    const formattedDate = this.followUpDate
      ? `${this.followUpDate}T00:00`
      : '';

    this.saving.set(true);

    this.leadService
      .saveFollowUp({
        leadId: current.id,
        statusName: this.statusName,
        followUpDate: formattedDate,
        branchName: this.branchName,
        departmentName: this.departmentName,
        assignedToName: this.employeeName,
        remark: this.remark,
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (updated) => {
          this.saved.emit(updated);
          this.closed.emit();
          void this.alertService.success(
            `Follow-up updated for "${updated.leadName}".`,
            'Lead Updated'
          );
        },
        error: () => {
          // Error alert handled by ApiService
        },
      });
  }
}
