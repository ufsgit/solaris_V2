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
import { Lead } from '../lead.model';
import { LeadService } from '../lead.service';

@Component({
  selector: 'app-follow-up-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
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
  branchName = '';
  departmentName = '';
  employeeName = '';
  remark = '';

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
    this.branchName = lead.branchName || '';
    this.departmentName = lead.departmentName || '';
    this.employeeName = lead.assignedToName || lead.assignedTo || '';
    this.remark = lead.lossReason || '';
  }

  private extractDateValue(raw: string): string {
    if (raw && raw.length >= 10) {
      return raw.slice(0, 10);
    }
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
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

    const current = this.lead;
    const formattedDate = this.followUpDate
      ? `${this.followUpDate}T00:00`
      : '';

    this.saving.set(true);

    this.leadService
      .updateLead(current.id, {
        leadName: current.leadName,
        countryCode: current.countryCode,
        phone: current.phone || current.phoneNumber,
        email: current.email,
        address: current.address,
        assignedToName: this.employeeName,
        userList: current.userList,
        companyName: current.companyName,
        branchName: this.branchName,
        departmentName: this.departmentName,
        enquiryForName: current.enquiryForName || current.enquiryFor,
        statusName: this.statusName,
        statusTypeName: current.statusTypeName,
        priorityName: current.priorityName || current.priority,
        followUpDate: formattedDate,
        lossReason: this.remark || current.lossReason,
        isFollow: Boolean(this.followUpDate) || current.isFollow,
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
