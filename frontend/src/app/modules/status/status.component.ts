import { CommonModule } from '@angular/common';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  DropdownComponent,
  DropdownOption,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { DataTableComponent } from '../../shared/components/data-table/data-table.component';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  SaveStatusPayload,
  StatusItem,
  StatusLookupOption,
} from '../../models/status.model';
import { AlertService } from '../../services/alert.service';
import { StatusService } from '../../services/status.service';

interface StatusFormModel {
  statusName: string;
  isFollow: boolean;
  color: string;
  sequence: number;
  isTransfer: boolean;
  transDepartmentId: number | null;
  statusTypeId: number | null;
  viewInId: number | null;
  isActive: boolean;
}

@Component({
  selector: 'app-status',
  standalone: true,
  imports: [CommonModule, FormsModule, AppNavbarComponent, DropdownComponent, DataTableComponent, ActionButtonComponent],
  templateUrl: './status.component.html',
  styleUrl: './status.component.scss',
})
export class StatusComponent implements OnInit {
  private readonly statusService = inject(StatusService);
  private readonly alertService = inject(AlertService);

  readonly statuses = signal<StatusItem[]>([]);
  readonly limit = 10;
  readonly viewTypes = signal<StatusLookupOption[]>([]);
  readonly statusTypes = signal<StatusLookupOption[]>([]);
  readonly departments = signal<StatusLookupOption[]>([]);

  readonly viewTypeOptions = computed<DropdownOption[]>(() =>
    this.viewTypes().map((vt) => ({ label: vt.name, value: vt.id }))
  );
  readonly statusTypeOptions = computed<DropdownOption[]>(() =>
    this.statusTypes().map((st) => ({ label: st.name, value: st.id }))
  );

  readonly loading = signal(false);
  readonly saving = signal(false);

  readonly searchQuery = signal('');
  readonly selectedViewInId = signal<number | 'All'>('All');
  readonly selectedStatusTypeId = signal<number | 'All'>('All');
  readonly yesNoOptions: SingleDropdownOption[] = [
    { id: 1, label: 'Yes' },
    { id: 0, label: 'No' },
  ];

  readonly viewTypeDropdownOptions = computed<SingleDropdownOption[]>(() =>
    this.viewTypes().map((vt) => ({ id: vt.id, label: vt.name }))
  );

  readonly statusTypeDropdownOptions = computed<SingleDropdownOption[]>(() =>
    this.statusTypes().map((st) => ({ id: st.id, label: st.name }))
  );

  readonly selectedViewInItems = signal<SingleDropdownOption[]>([]);
  readonly selectedStatusTypeItems = signal<SingleDropdownOption[]>([]);

  onViewInDropdownChange(items: SingleDropdownOption[]): void {
    this.selectedViewInItems.set(items);
    this.selectedViewInId.set(items[0]?.id ?? 'All');
  }

  onStatusTypeDropdownChange(items: SingleDropdownOption[]): void {
    this.selectedStatusTypeItems.set(items);
    this.selectedStatusTypeId.set(items[0]?.id ?? 'All');
  }

  readonly isModalOpen = signal(false);
  readonly editingStatusId = signal<number | null>(null);
  readonly statusPendingDelete = signal<StatusItem | null>(null);

  formModel: StatusFormModel = this.createEmptyForm();

  readonly filteredStatuses = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const viewIn = this.selectedViewInId();
    const statusType = this.selectedStatusTypeId();

    return this.statuses().filter((item) => {
      if (viewIn !== 'All' && item.viewInId !== Number(viewIn)) {
        return false;
      }
      if (statusType !== 'All' && item.statusTypeId !== Number(statusType)) {
        return false;
      }
      if (!query) return true;
      return (
        item.statusName.toLowerCase().includes(query) ||
        item.viewInName.toLowerCase().includes(query) ||
        item.statusTypeName.toLowerCase().includes(query) ||
        item.transDepartmentName.toLowerCase().includes(query)
      );
    });
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredStatuses().length / this.limit))
  );

  readonly pagedStatuses = computed(() => {
    const start = (this.page() - 1) * this.limit;
    return this.filteredStatuses().slice(start, start + this.limit);
  });

  readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    const cur = this.page();
    const pages: number[] = [];
    for (let i = Math.max(1, cur - 2); i <= Math.min(total, cur + 2); i++) {
      pages.push(i);
    }
    return pages;
  });

  get showingFrom(): number {
    return this.filteredStatuses().length === 0 ? 0 : (this.page() - 1) * this.limit + 1;
  }

  get showingTo(): number {
    return Math.min(this.filteredStatuses().length, this.page() * this.limit);
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
  }

  ngOnInit(): void {
    this.loadStatuses();
  }

  loadLookups(): void {
    this.statusService.getLookups().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.viewTypes.set(res.data.viewTypes || []);
          this.statusTypes.set(res.data.statusTypes || []);
          this.departments.set(res.data.departments || []);
        }
      },
    });
  }

  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly total = signal(0);

  loadStatuses(): void {
    this.loading.set(true);
    const viewIn = this.selectedViewInId();
    const statusType = this.selectedStatusTypeId();
    this.statusService
      .getStatuses({
        search: this.searchQuery(),
        viewInId: viewIn === 'All' ? null : viewIn,
        statusTypeId: statusType === 'All' ? null : statusType,
        page: this.page(),
        limit: this.pageSize(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          if (res.success) {
            const payload = res.data as unknown;
            if (Array.isArray(payload)) {
              this.statuses.set(payload);
              this.total.set(payload.length);
            } else if (payload && typeof payload === 'object' && 'items' in payload) {
              const paged = payload as { items: StatusItem[]; total?: number };
              this.statuses.set(paged.items || []);
              this.total.set(paged.total ?? paged.items?.length ?? 0);
            } else {
              this.statuses.set([]);
              this.total.set(0);
            }
          }
        },
        error: () => {
          this.alertService.error('Error', 'Failed to load statuses.');
        },
      });
  }

  onPageChange(nextPage: number): void {
    this.page.set(nextPage);
    this.loadStatuses();
  }

  openAddModal(): void {
    this.editingStatusId.set(null);
    const defaultViewIn = this.viewTypes()[0]?.id ?? null;
    this.formModel = {
      ...this.createEmptyForm(),
      viewInId: defaultViewIn,
      sequence: this.statuses().length + 1,
    };
    this.isModalOpen.set(true);
  }

  openEditModal(item: StatusItem): void {
    this.editingStatusId.set(item.statusId);
    this.formModel = {
      statusName: item.statusName,
      isFollow: item.isFollow,
      isRemark: Boolean((item as any).isRemark),
      color: item.color || '#007bff',
      sequence: item.sequence,
      isTransfer: Number(item.isTransfer) || 0,
      transferId: (item as any).transferId ?? item.transDepartmentId ?? null,
      transferName: (item as any).transferName ?? item.transDepartmentName ?? '',
      transDepartmentId: item.transDepartmentId,
      statusTypeId: item.statusTypeId,
      statusTypeName: item.statusTypeName,
      viewInId: item.viewInId,
      viewInName: item.viewInName,
      isActive: item.isActive,
    } as any;
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.isModalOpen.set(false);
    this.editingStatusId.set(null);
  }

  onTransferToggle(checked: boolean): void {
    (this.formModel as any).isTransfer = checked ? 1 : 0;
    if (!checked) {
      this.formModel.transDepartmentId = null;
      (this.formModel as any).transferId = null;
      (this.formModel as any).transferName = '';
    }
  }

  saveStatus(): void {
    const trimmedName = this.formModel.statusName.trim();
    if (!trimmedName) {
      this.alertService.warning('Validation', 'Please enter a status name.');
      return;
    }
    if (!this.formModel.viewInId) {
      this.alertService.warning('Validation', 'Please select a View In option.');
      return;
    }

    const transferType = Number((this.formModel as any).isTransfer) || 0;
    const payload = {
      statusName: trimmedName,
      isFollow: Boolean(this.formModel.isFollow),
      isRemark: Boolean((this.formModel as any).isRemark),
      color: this.formModel.color || '#007bff',
      sequence: Number(this.formModel.sequence) || 0,
      isTransfer: transferType,
      transferId:
        transferType > 0 && transferType !== 4
          ? ((this.formModel as any).transferId ?? this.formModel.transDepartmentId ?? null)
          : null,
      transferName:
        transferType > 0 && transferType !== 4
          ? ((this.formModel as any).transferName ?? '')
          : '',
      transDepartmentId:
        transferType === 1
          ? ((this.formModel as any).transferId ?? this.formModel.transDepartmentId ?? null)
          : null,
      statusTypeId: this.formModel.statusTypeId || null,
      viewInId: Number(this.formModel.viewInId),
      isActive: Boolean(this.formModel.isActive),
    } as unknown as SaveStatusPayload;

    const editingId = this.editingStatusId();
    this.saving.set(true);

    const request$ = editingId
      ? this.statusService.updateStatus(editingId, payload)
      : this.statusService.createStatus(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (res) => {
        if (res.success) {
          this.isModalOpen.set(false);
          this.editingStatusId.set(null);
          this.alertService.success(
            editingId ? 'Status Updated' : 'Status Created',
            res.message || 'Status saved successfully.'
          );
          this.loadStatuses();
        }
      },
      error: (err) => {
        this.alertService.error(
          'Save Failed',
          err?.error?.message || 'Unable to save status.'
        );
      },
    });
  }

  toggleActive(item: StatusItem): void {
    const nextState = !item.isActive;
    this.statusService.toggleStatusActive(item.statusId, nextState).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.statuses.update((list) =>
            list.map((s) => (s.statusId === item.statusId ? res.data : s))
          );
        }
      },
      error: () => {
        this.alertService.error('Error', 'Failed to update status state.');
      },
    });
  }

  confirmDelete(item: StatusItem): void {
    this.statusPendingDelete.set(item);
  }

  cancelDelete(): void {
    this.statusPendingDelete.set(null);
  }

  deleteConfirmed(): void {
    const target = this.statusPendingDelete();
    if (!target) return;

    this.saving.set(true);
    this.statusService
      .deleteStatus(target.statusId)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          if (res.success) {
            this.statusPendingDelete.set(null);
            this.statuses.update((list) =>
              list.filter((s) => s.statusId !== target.statusId)
            );
            this.alertService.success('Deleted', 'Status removed successfully.');
          }
        },
        error: () => {
          this.alertService.error('Error', 'Failed to delete status.');
        },
      });
  }

  getBadgeStyle(color: string): Record<string, string> {
    const hex = (color || '#007bff').trim();
    return {
      color: hex,
      backgroundColor: `${hex}18`,
      borderColor: `${hex}35`,
    };
  }

  private createEmptyForm(): StatusFormModel {
    return {
      statusName: '',
      isFollow: true,
      color: '#007bff',
      sequence: 1,
      isTransfer: false,
      transDepartmentId: null,
      statusTypeId: null,
      viewInId: null,
      isActive: true,
    };
  }
}
