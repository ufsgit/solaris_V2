import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { DataTableComponent } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import {
  BranchCompanyOption,
  BranchSavePayload,
  ManagedBranch,
} from '../../models/branch.model';
import { AlertService } from '../../services/alert.service';
import { BranchService } from '../../services/branch.service';

interface BranchFormModel {
  branchName: string;
  companyId: number | null;
  contactPerson: string;
  phone: string;
  email: string;
  pincode: string;
  address: string;
  gstNo: string;
  panCardNo: string;
  bankName: string;
  bankHolderName: string;
  bankAccountNo: string;
  ifscCode: string;
  bankBranch: string;
  isActive: boolean;
}

@Component({
  selector: 'app-branch-management',
  standalone: true,
  imports: [CommonModule, FormsModule, AppNavbarComponent, ActionButtonComponent, DataTableComponent, DebouncedSearchComponent, DropdownComponent, ConfirmModalComponent],
  templateUrl: './branch-management.component.html',
  styleUrl: './branch-management.component.scss',
})
export class BranchManagementComponent implements OnInit {
  private readonly alertService = inject(AlertService);
  private readonly branchService = inject(BranchService);

  readonly branches = signal<ManagedBranch[]>([]);
  readonly companies = signal<BranchCompanyOption[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly togglingBranchId = signal<number | null>(null);

  readonly searchQuery = signal('');
  readonly selectedStatus = signal<'All' | 'Active' | 'Inactive'>('All');
  readonly selectedCompany = signal<string>('All');
  readonly selectedCompanyFilterItems = signal<SingleDropdownOption[]>([]);
  selectedFormCompanyItems: SingleDropdownOption[] = [];
  readonly sortField = signal<'branchName' | 'companyName'>('branchName');
  readonly sortAsc = signal(true);

  readonly currentPage = signal(1);
  readonly pageSizeOptions = [5, 10, 20, 50];
  readonly pageSize = signal(10);

  // Add / Edit modal state
  readonly isModalOpen = signal(false);
  readonly editingBranchId = signal<number | null>(null);
  readonly formSubmitted = signal(false);
  formModel: BranchFormModel = this.createEmptyForm();

  // Delete confirmation modal state
  readonly branchPendingDelete = signal<ManagedBranch | null>(null);

  readonly totalBranchesCount = computed(() => this.branches().length);
  readonly companyFilterOptions = computed<{ value: string; label: string }[]>(() =>
    this.companies().map((c) => ({ label: c.name, value: String(c.id) }))
  );
  readonly activeBranchesCount = computed(
    () => this.branches().filter((b) => b.isActive).length
  );
  readonly inactiveBranchesCount = computed(
    () => this.branches().filter((b) => !b.isActive).length
  );

  readonly filteredBranches = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const status = this.selectedStatus();
    const company = this.selectedCompany();
    const field = this.sortField();
    const asc = this.sortAsc();

    return this.branches()
      .filter((branch) => {
        if (status === 'Active' && !branch.isActive) return false;
        if (status === 'Inactive' && branch.isActive) return false;
        if (company !== 'All' && String(branch.companyId) !== company) {
          return false;
        }
        if (!query) return true;

        return (
          branch.branchName.toLowerCase().includes(query) ||
          branch.companyName.toLowerCase().includes(query) ||
          branch.contactPerson.toLowerCase().includes(query) ||
          branch.phone.toLowerCase().includes(query) ||
          branch.email.toLowerCase().includes(query) ||
          branch.address.toLowerCase().includes(query) ||
          branch.gstNo.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        const valA = (a[field] || '').toLowerCase();
        const valB = (b[field] || '').toLowerCase();
        if (valA < valB) return asc ? -1 : 1;
        if (valA > valB) return asc ? 1 : -1;
        return 0;
      });
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredBranches().length / this.pageSize()))
  );

  readonly pagedBranches = computed(() => {
    const size = this.pageSize();
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * size;
    return this.filteredBranches().slice(start, start + size);
  });

  readonly pageRangeLabel = computed(() => {
    const total = this.filteredBranches().length;
    if (total === 0) return 'Showing 0 branches';
    const size = this.pageSize();
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * size + 1;
    const end = Math.min(page * size, total);
    return `Showing ${start}–${end} of ${total} branches`;
  });

  readonly pageNumbers = computed<(number | '...')[]>(() => {
    const total = this.totalPages();
    const current = Math.min(this.currentPage(), total);
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages: (number | '...')[] = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    if (start > 2) pages.push('...');
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < total - 1) pages.push('...');
    pages.push(total);
    return pages;
  });

  private readonly emailRegex =
    /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.loading.set(true);
    this.branchService
      .getBranches()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.branches.set(res?.data ?? []);
        },
        error: () => {
          // Handled by ApiService
        },
      });

    this.branchService.getCompanies().subscribe({
      next: (res) => {
        this.companies.set(res?.data ?? []);
      },
    });
  }

  setStatusFilter(status: 'All' | 'Active' | 'Inactive'): void {
    this.selectedStatus.set(status);
    this.currentPage.set(1);
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1);
  }

  refreshCompanies(): void {
    this.branchService.getCompanies().subscribe({
      next: (res) => {
        this.companies.set(res?.data ?? []);
      },
    });
  }

  onCompanyFilterDropdownChange(items: SingleDropdownOption[]): void {
    this.selectedCompanyFilterItems.set(items);
    this.onCompanyFilterChange(items[0] ? String(items[0].id) : 'All');
  }

  onFormCompanySelect(items: SingleDropdownOption[]): void {
    this.selectedFormCompanyItems = items;
    this.formModel.companyId = items[0]?.id ?? null;
  }

  onCompanyFilterChange(value: string): void {
    this.selectedCompany.set(value);
    this.currentPage.set(1);
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.selectedStatus.set('All');
    this.selectedCompany.set('All');
    this.selectedCompanyFilterItems.set([]);
    this.currentPage.set(1);
  }

  toggleSort(field: 'branchName' | 'companyName'): void {
    if (this.sortField() === field) {
      this.sortAsc.update((v) => !v);
    } else {
      this.sortField.set(field);
      this.sortAsc.set(true);
    }
  }

  openAddModal(): void {
    this.editingBranchId.set(null);
    this.formSubmitted.set(false);
    this.formModel = this.createEmptyForm();
    this.selectedFormCompanyItems = [];
    this.isModalOpen.set(true);
  }

  openEditModal(branch: ManagedBranch): void {
    this.editingBranchId.set(branch.id);
    this.formSubmitted.set(false);
    this.selectedFormCompanyItems = branch.companyId
      ? [{ id: branch.companyId, label: branch.companyName || '' }]
      : [];
    this.formModel = {
      branchName: branch.branchName,
      companyId: branch.companyId,
      contactPerson: branch.contactPerson,
      phone: branch.phone,
      email: branch.email,
      pincode: branch.pincode,
      address: branch.address,
      gstNo: branch.gstNo,
      panCardNo: branch.panCardNo,
      bankName: branch.bankName,
      bankHolderName: branch.bankHolderName,
      bankAccountNo: branch.bankAccountNo,
      ifscCode: branch.ifscCode,
      bankBranch: branch.bankBranch,
      isActive: branch.isActive,
    };
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.isModalOpen.set(false);
    this.editingBranchId.set(null);
    this.formSubmitted.set(false);
  }

  onDigitsInput(event: Event, field: 'phone' | 'pincode', maxLen: number): void {
    const input = event.target as HTMLInputElement;
    const clean = input.value.replace(/[^0-9]/g, '').slice(0, maxLen);
    input.value = clean;
    this.formModel[field] = clean;
  }

  onUpperAlnumInput(event: Event, field: 'gstNo' | 'panCardNo' | 'ifscCode', maxLen: number): void {
    const input = event.target as HTMLInputElement;
    const clean = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, maxLen);
    input.value = clean;
    this.formModel[field] = clean;
  }

  isEmailInvalid(): boolean {
    const email = this.formModel.email.trim();
    if (!email) return false;
    return !this.emailRegex.test(email);
  }

  saveBranch(): void {
    if (this.saving()) return;

    this.formSubmitted.set(true);
    const branchName = this.formModel.branchName.trim();
    const companyId = Number(this.formModel.companyId);
    const email = this.formModel.email.trim();

    if (!branchName) {
      void this.alertService.error('Branch name is required.');
      return;
    }

    if (!Number.isInteger(companyId) || companyId <= 0) {
      void this.alertService.error('Please select a company.');
      return;
    }

    if (email && !this.emailRegex.test(email)) {
      void this.alertService.error(
        'Please enter a valid email address (e.g. branch@company.com).'
      );
      return;
    }

    const phone = this.formModel.phone.trim();
    if (phone && !/^\d{10}$/.test(phone)) {
      void this.alertService.error('Phone number must be 10 digits.');
      return;
    }

    const pincode = this.formModel.pincode.trim();
    if (pincode && !/^\d{6}$/.test(pincode)) {
      void this.alertService.error('Pincode must be 6 digits.');
      return;
    }

    const gstNo = this.formModel.gstNo.trim().toUpperCase();
    if (gstNo && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstNo)) {
      void this.alertService.error('Please enter a valid 15-character GSTIN.');
      return;
    }

    const panCardNo = this.formModel.panCardNo.trim().toUpperCase();
    if (panCardNo && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(panCardNo)) {
      void this.alertService.error('Please enter a valid 10-character PAN number.');
      return;
    }

    const ifscCode = this.formModel.ifscCode.trim().toUpperCase();
    if (ifscCode && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode)) {
      void this.alertService.error('Please enter a valid 11-character IFSC code.');
      return;
    }

    const selectedCompany = this.companies().find((c) => c.id === companyId);

    const payload: BranchSavePayload = {
      branchName,
      companyId,
      companyName: selectedCompany?.name ?? '',
      contactPerson: this.formModel.contactPerson.trim(),
      phone: this.formModel.phone.trim(),
      email,
      pincode: this.formModel.pincode.trim(),
      address: this.formModel.address.trim(),
      gstNo: this.formModel.gstNo.trim(),
      panCardNo: this.formModel.panCardNo.trim(),
      bankName: this.formModel.bankName.trim(),
      bankHolderName: this.formModel.bankHolderName.trim(),
      bankAccountNo: this.formModel.bankAccountNo.trim(),
      ifscCode: this.formModel.ifscCode.trim(),
      bankBranch: this.formModel.bankBranch.trim(),
      isActive: this.formModel.isActive,
    };

    const editId = this.editingBranchId();
    this.saving.set(true);

    if (editId !== null) {
      this.branchService
        .updateBranch(editId, payload)
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: (res) => {
            if (res?.data) {
              this.branches.update((list) =>
                list.map((b) => (b.id === editId ? res.data : b))
              );
            }
            this.isModalOpen.set(false);
            this.editingBranchId.set(null);
            this.formSubmitted.set(false);
            void this.alertService.success(
              res?.message || `${branchName} updated successfully.`
            );
          },
          error: () => {
            // Handled by ApiService
          },
        });
      return;
    }

    this.branchService
      .createBranch(payload)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          if (res?.data) {
            this.branches.update((list) => [res.data, ...list]);
          }
          this.currentPage.set(1);
          this.isModalOpen.set(false);
          this.editingBranchId.set(null);
          this.formSubmitted.set(false);
          void this.alertService.success(
            res?.message || `${branchName} added successfully.`
          );
        },
        error: () => {
          // Handled by ApiService
        },
      });
  }

  toggleBranchStatus(branch: ManagedBranch): void {
    if (this.togglingBranchId() === branch.id) return;

    const nextActive = !branch.isActive;
    this.togglingBranchId.set(branch.id);

    this.branchService
      .updateBranchStatus(branch.id, nextActive)
      .pipe(finalize(() => this.togglingBranchId.set(null)))
      .subscribe({
        next: (res) => {
          this.branches.update((list) =>
            list.map((b) =>
              b.id === branch.id
                ? res?.data ?? { ...b, isActive: nextActive }
                : b
            )
          );
          void this.alertService.success(
            res?.message ||
              `${branch.branchName} is now ${nextActive ? 'Active' : 'Inactive'}.`
          );
        },
        error: () => {
          // Handled by ApiService
        },
      });
  }

  requestDelete(branch: ManagedBranch): void {
    this.branchPendingDelete.set(branch);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.branchPendingDelete.set(null);
  }

  confirmDelete(): void {
    const target = this.branchPendingDelete();
    if (!target || this.saving()) return;

    this.saving.set(true);
    this.branchService
      .deleteBranch(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          this.branches.update((list) =>
            list.filter((b) => b.id !== target.id)
          );
          this.branchPendingDelete.set(null);
          void this.alertService.success(
            res?.message || `${target.branchName} was deleted.`
          );
        },
        error: () => {
          // Handled by ApiService
        },
      });
  }

  getAvatarTone(name: string): number {
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) {
      hash = (hash * 31 + name.charCodeAt(i)) | 0;
    }
    return Math.abs(hash) % 6;
  }

  getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase() || 'BR';
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(Number(size) || 10);
    this.currentPage.set(1);
  }

  private createEmptyForm(): BranchFormModel {
    return {
      branchName: '',
      companyId: this.companies()[0]?.id ?? null,
      contactPerson: '',
      phone: '',
      email: '',
      pincode: '',
      address: '',
      gstNo: '',
      panCardNo: '',
      bankName: '',
      bankHolderName: '',
      bankAccountNo: '',
      ifscCode: '',
      bankBranch: '',
      isActive: true,
    };
  }
}
