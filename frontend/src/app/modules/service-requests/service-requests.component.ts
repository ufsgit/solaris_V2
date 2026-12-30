import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  SaveServiceRequestPayload,
  ServiceRequest,
} from '../../models/service-request.model';
import { AlertService } from '../../services/alert.service';
import { ServiceRequestService } from '../../services/service-request.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { ServiceRequestModalComponent } from './service-request-modal/service-request-modal.component';

@Component({
  selector: 'app-service-requests',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    ActionButtonComponent,
    ConfirmModalComponent,
    DataTableComponent,
    DebouncedSearchComponent,
    DropdownComponent,
    ServiceRequestModalComponent,
  ],
  templateUrl: './service-requests.component.html',
  styleUrl: './service-requests.component.scss',
})
export class ServiceRequestsComponent implements OnInit {
  private readonly serviceRequestService = inject(ServiceRequestService);
  private readonly alertService = inject(AlertService);

  readonly statusOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Status' },
    { id: 1, label: 'OPEN' },
    { id: 2, label: 'ASSIGNED' },
    { id: 3, label: 'IN_PROGRESS' },
    { id: 4, label: 'RESOLVED' },
    { id: 5, label: 'CLOSED' },
  ];

  readonly serviceRequests = signal<ServiceRequest[]>([]);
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
  readonly editingRequest = signal<ServiceRequest | null>(null);
  readonly deletingRequest = signal<ServiceRequest | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'ticketNo', label: 'Ticket No' },
    { key: 'companyId', label: 'Company ID' },
    { key: 'customerId', label: 'Customer ID' },
    { key: 'techDisplay', label: 'Technician ID' },
    { key: 'scheduledDateDisplay', label: 'Scheduled' },
    { key: 'issueDisplay', label: 'Issue' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'activeLabel', label: 'Active', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.serviceRequests().map((sr, idx) => ({
      ...sr,
      rowNo: start + idx + 1,
      techDisplay: sr.assignedTechId ?? '—',
      issueDisplay:
        sr.issueDescription && sr.issueDescription.length > 60
          ? sr.issueDescription.slice(0, 60) + '…'
          : sr.issueDescription || '—',
      statusVariant: this.getStatusVariant(sr.status),
      activeLabel: sr.isActive ? 'Active' : 'Inactive',
      activeLabelVariant: sr.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    if (current === 'ALL') return [this.statusOptions[0]];
    return this.statusOptions.filter((o) => o.label === current);
  }

  ngOnInit(): void {
    this.loadServiceRequests();
  }

  loadServiceRequests(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.serviceRequestService
      .getServiceRequests({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.serviceRequests.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load service requests.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadServiceRequests();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const selected = items[0];
    this.statusFilter.set(!selected || selected.id === 0 ? 'ALL' : selected.label);
    this.page.set(1);
    this.loadServiceRequests();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadServiceRequests();
  }

  openAddModal(): void {
    this.editingRequest.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: ServiceRequest): void {
    this.editingRequest.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingRequest.set(null);
  }

  saveServiceRequest(payload: SaveServiceRequestPayload): void {
    const editing = this.editingRequest();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.serviceRequestService.updateServiceRequest(editing.id, payload)
      : this.serviceRequestService.createServiceRequest(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingRequest.set(null);
        void this.alertService.success(
          editing ? 'Service request updated.' : 'Service request created.'
        );
        this.loadServiceRequests();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save service request.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: ServiceRequest): void {
    this.deletingRequest.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingRequest.set(null);
  }

  executeDelete(): void {
    const target = this.deletingRequest();
    if (!target) return;
    this.saving.set(true);

    this.serviceRequestService
      .deleteServiceRequest(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingRequest.set(null);
          void this.alertService.success('Service request deleted.');
          this.loadServiceRequests();
        },
        error: () => {
          this.deletingRequest.set(null);
          this.errorMessage.set('Failed to delete service request.');
        },
      });
  }

  private getStatusVariant(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'RESOLVED':
      case 'CLOSED':
        return 'success';
      case 'ASSIGNED':
      case 'IN_PROGRESS':
        return 'warning';
      case 'OPEN':
        return 'info';
      default:
        return 'neutral';
    }
  }
}
