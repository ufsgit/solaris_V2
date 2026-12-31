import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { JobCard, SaveJobCardPayload } from '../../models/job-card.model';
import { AlertService } from '../../services/alert.service';
import { JobCardService } from '../../services/job-card.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import { DropdownComponent, SingleDropdownOption } from '../../shared/components/dropdown/dropdown.component';
import { JobCardModalComponent } from './job-card-modal/job-card-modal.component';

@Component({
  selector: 'app-job-cards',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    DataTableComponent,
    DebouncedSearchComponent,
    DropdownComponent,
    ActionButtonComponent,
    ConfirmModalComponent,
    JobCardModalComponent,
  ],
  templateUrl: './job-cards.component.html',
  styleUrl: './job-cards.component.scss',
})
export class JobCardsComponent implements OnInit {
  private readonly jobCardService = inject(JobCardService);
  private readonly alertService = inject(AlertService);

  readonly statusOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Status' },
    { id: 1, label: 'OPEN' },
    { id: 2, label: 'IN_PROGRESS' },
    { id: 3, label: 'COMPLETED' },
    { id: 4, label: 'CANCELLED' },
  ];

  readonly jobCards = signal<JobCard[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly statusFilter = signal('ALL');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingJobCard = signal<JobCard | null>(null);
  readonly deletingJobCard = signal<JobCard | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'jobCardNo', label: 'Job Card No' },
    { key: 'serviceRequestDisplay', label: 'Service Request' },
    { key: 'technicianDisplay', label: 'Technician' },
    { key: 'labourChargesDisplay', label: 'Labour Charges' },
    { key: 'startedAtDisplay', label: 'Started At' },
    { key: 'completedAtDisplay', label: 'Completed At' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'activeLabel', label: 'Active', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.jobCards().map((jc, idx) => ({
      ...jc,
      rowNo: start + idx + 1,
      serviceRequestDisplay: jc.serviceRequestTicketNo || `SR #${jc.serviceRequestId}`,
      technicianDisplay: jc.technicianName || `User #${jc.technicianId}`,
      labourChargesDisplay: Number(jc.labourCharges ?? 0).toFixed(2),
      startedAtDisplay: jc.startedAtDisplay || '—',
      completedAtDisplay: jc.completedAtDisplay || '—',
      statusVariant: this.getStatusVariant(jc.status),
      activeLabel: jc.isActive ? 'Active' : 'Inactive',
      activeLabelVariant: jc.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    if (current === 'ALL') return [this.statusOptions[0]];
    return this.statusOptions.filter((o) => o.label === current);
  }

  ngOnInit(): void {
    this.loadJobCards();
  }

  loadJobCards(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    const statusParam = this.statusFilter() === 'ALL' ? '' : this.statusFilter();
    this.jobCardService
      .getJobCards({
        search: this.search(),
        status: statusParam,
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          const list = res?.data || [];
          this.jobCards.set(list);
          this.total.set(res?.pagination?.total ?? list.length);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.message || 'Failed to load job cards.');
        },
      });
  }

  onSearchChange(term: string): void {
    this.search.set(term);
    this.page.set(1);
    this.loadJobCards();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const selected = items?.[0];
    this.statusFilter.set(!selected || Number(selected.id) === 0 ? 'ALL' : selected.label);
    this.page.set(1);
    this.loadJobCards();
  }

  goToPage(nextPage: number): void {
    this.page.set(nextPage);
    this.loadJobCards();
  }

  openAddModal(): void {
    this.editingJobCard.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: Record<string, unknown>): void {
    const jc = this.jobCards().find((item) => item.id === Number(row['id'])) || null;
    this.editingJobCard.set(jc);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingJobCard.set(null);
  }

  saveJobCard(payload: SaveJobCardPayload): void {
    if (this.saving()) return;
    this.saving.set(true);
    const current = this.editingJobCard();
    const req$ = current
      ? this.jobCardService.updateJobCard(current.id, payload)
      : this.jobCardService.createJobCard(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.closeModal();
        this.alertService.success(
          current ? 'Job card updated successfully.' : 'Job card created successfully.'
        );
        this.loadJobCards();
      },
      error: (err) => {
        this.alertService.error(err?.error?.message || 'Failed to save job card.');
      },
    });
  }

  confirmDelete(row: Record<string, unknown>): void {
    const jc = this.jobCards().find((item) => item.id === Number(row['id'])) || null;
    this.deletingJobCard.set(jc);
  }

  cancelDelete(): void {
    this.deletingJobCard.set(null);
  }

  executeDelete(): void {
    const target = this.deletingJobCard();
    if (!target) return;
    this.saving.set(true);
    this.jobCardService
      .deleteJobCard(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingJobCard.set(null);
          this.alertService.success('Job card deleted successfully.');
          this.loadJobCards();
        },
        error: (err) => {
          this.alertService.error(err?.error?.message || 'Failed to delete job card.');
        },
      });
  }

  private getStatusVariant(status: string): string {
    switch (status) {
      case 'OPEN':
        return 'info';
      case 'IN_PROGRESS':
        return 'warning';
      case 'COMPLETED':
        return 'success';
      case 'CANCELLED':
        return 'danger';
      default:
        return 'neutral';
    }
  }
}
