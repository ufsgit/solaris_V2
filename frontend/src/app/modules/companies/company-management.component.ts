import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  AppNavItem,
  AppNavbarComponent,
} from '../../../../centralized/app-navbar.component';
import { DataTableComponent } from '../../shared/components/data-table/data-table.component';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { AlertService } from '../../services/alert.service';
import {
  CompaniesService,
  CompanyDetail,
  CompanyFinancialYear,
  CompanyGstConfig,
  CompanyProfile,
  CompanySettings,
  CompanyStats,
  CompanySummary,
} from '../../services/companies.service';

type ConfigTab = 'profile' | 'settings' | 'gst' | 'fy';

function emptyProfile(): CompanyProfile {
  return {
    companyName: '',
    companyCode: '',
    legalName: '',
    email: '',
    phone: '',
    address: '',
    gstNumber: '',
    logo: '',
    isActive: true,
  };
}

function emptySettings(): CompanySettings {
  return {
    currencyCode: 'INR',
    currencySymbol: '₹',
    timezone: 'Asia/Kolkata',
    dateFormat: 'DD/MM/YYYY',
    decimalPlaces: 2,
    invoicePrefix: 'INV-',
    leadPrefix: 'LD-',
    defaultCountryCode: '+91',
    autoAssignLeads: false,
    enableFollowupReminders: true,
  };
}

function emptyGst(): CompanyGstConfig {
  return {
    gstEnabled: true,
    gstin: '',
    gstType: 'Regular',
    stateName: '',
    stateCode: '',
    defaultCgstRate: 9,
    defaultSgstRate: 9,
    defaultIgstRate: 18,
    hsnSacDefault: '',
    reverseChargeApplicable: false,
    eInvoiceEnabled: false,
  };
}

function emptyFy(): CompanyFinancialYear {
  const year = new Date().getFullYear();
  return {
    fyName: `FY ${year}-${String(year + 1).slice(-2)}`,
    fyCode: `FY${String(year).slice(-2)}-${String(year + 1).slice(-2)}`,
    startDate: `${year}-04-01`,
    endDate: `${year + 1}-03-31`,
    isCurrent: true,
    isLocked: false,
    isActive: true,
  };
}

@Component({
  selector: 'app-company-management',
  standalone: true,
  imports: [CommonModule, FormsModule, AppNavbarComponent, ActionButtonComponent, DataTableComponent, DebouncedSearchComponent, DropdownComponent, ConfirmModalComponent],
  templateUrl: './company-management.component.html',
  styleUrl: './company-management.component.scss',
})
export class CompanyManagementComponent implements OnInit {
  private readonly companiesService = inject(CompaniesService);
  private readonly alertService = inject(AlertService);

  readonly navItems: AppNavItem[] = [
    { id: 'dashboard', label: 'Dashboard', route: '/dashboard' },
    { id: 'companies', label: 'Companies', route: '/companies' },
  ];

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly companies = signal<CompanySummary[]>([]);
  readonly selectedId = signal<number | null>(null);
  readonly isCreating = signal(false);
  readonly showForm = signal(false);
  readonly confirmDeleteOpen = signal(false);
  readonly fyPendingDelete = signal<CompanyFinancialYear | null>(null);
  readonly deleting = signal(false);
  readonly activeTab = signal<ConfigTab>('profile');
  readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);
  readonly stats = signal<CompanyStats>({
    totalCount: 0,
    activeCount: 0,
    gstCount: 0,
    fyTotalCount: 0,
  });

  searchQuery = '';
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  profileForm: CompanyProfile = emptyProfile();
  settingsForm: CompanySettings = emptySettings();
  gstForm: CompanyGstConfig = emptyGst();
  financialYears = signal<CompanyFinancialYear[]>([]);
  fyForm: CompanyFinancialYear = emptyFy();
  editingFyId = signal<number | null>(null);

  readonly totalCount = computed(() => this.stats().totalCount);
  readonly activeCount = computed(() => this.stats().activeCount);
  readonly gstCount = computed(() => this.stats().gstCount);
  readonly fyTotalCount = computed(() => this.stats().fyTotalCount);

  readonly dateFormatOptions: SingleDropdownOption[] = [
    { id: 1, label: 'DD/MM/YYYY' },
    { id: 2, label: 'MM/DD/YYYY' },
    { id: 3, label: 'YYYY-MM-DD' },
  ];
  readonly gstTypeOptions: SingleDropdownOption[] = [
    { id: 1, label: 'Regular' },
    { id: 2, label: 'Composition' },
    { id: 3, label: 'Unregistered' },
    { id: 4, label: 'SEZ' },
  ];

  get selectedDateFormatItems(): SingleDropdownOption[] {
    return this.settingsForm.dateFormat ? [{ id: 0, label: this.settingsForm.dateFormat }] : [];
  }

  get selectedGstTypeItems(): SingleDropdownOption[] {
    return this.gstForm.gstType ? [{ id: 0, label: this.gstForm.gstType }] : [];
  }

  onDateFormatSelect(items: SingleDropdownOption[]): void {
    this.settingsForm.dateFormat = items[0]?.label ?? 'DD/MM/YYYY';
  }

  onGstTypeSelect(items: SingleDropdownOption[]): void {
    this.gstForm.gstType = (items[0]?.label as CompanyGstConfig['gstType']) ?? 'Regular';
  }

  ngOnInit(): void {
    this.loadCompanies(false);
  }

  loadCompanies(autoSelectFirst = false): void {
    this.loading.set(true);
    this.companiesService
      .listPaginated(this.searchQuery, this.statusFilter(), this.page(), this.limit())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.companies.set(res.data);
          this.total.set(res.pagination.total);
          this.totalPages.set(res.pagination.totalPages);
          this.page.set(res.pagination.page);
          this.stats.set(res.stats);
          if (autoSelectFirst && res.data.length > 0 && !this.selectedId() && !this.isCreating()) {
            this.selectCompany(res.data[0].companyId);
          }
        },
        error: () => {},
      });
  }

  onSearchChange(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.page.set(1);
      this.loadCompanies();
    }, 300);
  }

  getInitials(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'CO';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  getAvatarTone(name: string): number {
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) {
      hash = (hash * 31 + name.charCodeAt(i)) | 0;
    }
    return Math.abs(hash) % 6;
  }

  setStatusFilter(status: 'all' | 'active' | 'inactive'): void {
    if (this.statusFilter() === status) return;
    this.statusFilter.set(status);
    this.page.set(1);
    this.loadCompanies();
  }

  resetFilters(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
    }
    this.searchQuery = '';
    this.statusFilter.set('all');
    this.page.set(1);
    this.loadCompanies();
  }

  onPageChange(nextPage: number): void {
    if (nextPage === this.page() || nextPage < 1 || nextPage > this.totalPages()) return;
    this.page.set(nextPage);
    this.loadCompanies();
  }

  companyInitials(name: string): string {
    const words = (name || '').trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return 'CO';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  startCreate(): void {
    this.showForm.set(true);
    this.isCreating.set(true);
    this.selectedId.set(null);
    this.activeTab.set('profile');
    this.profileForm = emptyProfile();
    this.settingsForm = emptySettings();
    this.gstForm = emptyGst();
    this.financialYears.set([]);
    this.fyForm = emptyFy();
    this.editingFyId.set(null);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.isCreating.set(false);
    this.selectedId.set(null);
  }

  selectCompany(companyId: number): void {
    this.showForm.set(true);
    this.isCreating.set(false);
    this.selectedId.set(companyId);
    this.loading.set(true);
    this.companiesService
      .getById(companyId)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (detail) => this.applyDetail(detail),
        error: () => {},
      });
  }

  setTab(tab: ConfigTab): void {
    if (this.isCreating() && tab !== 'profile') {
      void this.alertService.info(
        'Please register the company profile first before configuring settings, GST, or financial years.'
      );
      return;
    }
    this.activeTab.set(tab);
  }

  private readonly gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
  private readonly phoneRegex = /^\d{10}$/;
  private readonly emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  onGstInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const clean = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15);
    input.value = clean;
    this.profileForm.gstNumber = clean;
  }

  onPhoneInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const clean = input.value.replace(/[^0-9]/g, '').slice(0, 10);
    input.value = clean;
    this.profileForm.phone = clean;
  }

  onNoSpaceInput(event: Event, field: 'email' | 'logo'): void {
    const input = event.target as HTMLInputElement;
    const clean = input.value.replace(/\s+/g, '');
    input.value = clean;
    this.profileForm[field] = clean;
  }

  private isValidLogoUrl(value: string): boolean {
    if (value.startsWith('/uploads/')) return true;
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  saveProfile(): void {
    if (!this.profileForm.companyName.trim() || !this.profileForm.companyCode.trim()) {
      void this.alertService.error('Company name and company code are required.');
      return;
    }

    const gst = (this.profileForm.gstNumber || '').trim().toUpperCase();
    if (gst && !this.gstRegex.test(gst)) {
      void this.alertService.error('Please enter a valid 15-character GSTIN (e.g. 22AAAAA0000A1Z5).');
      return;
    }

    const email = (this.profileForm.email || '').trim();
    if (email && !this.emailRegex.test(email)) {
      void this.alertService.error('Please enter a valid email address.');
      return;
    }

    const phone = (this.profileForm.phone || '').trim();
    if (phone && !this.phoneRegex.test(phone)) {
      void this.alertService.error('Phone number must be 10 digits.');
      return;
    }

    const logo = (this.profileForm.logo || '').trim();
    if (logo && !this.isValidLogoUrl(logo)) {
      void this.alertService.error('Logo URL must be a valid http(s) URL or /uploads/... path.');
      return;
    }

    this.saving.set(true);
    const id = this.selectedId();
    const request$ = id
      ? this.companiesService.update(id, this.profileForm)
      : this.companiesService.create(this.profileForm);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (res) => {
        void this.alertService.success(
          res.message || (id ? 'Company updated.' : 'Company registered.')
        );
        this.isCreating.set(false);
        this.showForm.set(false);
        this.selectedId.set(null);
        this.profileForm = emptyProfile();
        this.loadCompanies(false);
      },
      error: () => {},
    });
  }

  deleteSelectedCompany(): void {
    if (!this.selectedId()) return;
    this.confirmDeleteOpen.set(true);
  }

  cancelDeleteCompany(): void {
    if (this.deleting()) return;
    this.confirmDeleteOpen.set(false);
  }

  confirmDeleteCompany(): void {
    const id = this.selectedId();
    if (!id || this.deleting()) return;

    this.deleting.set(true);
    this.companiesService
      .remove(id)
      .pipe(finalize(() => this.deleting.set(false)))
      .subscribe({
        next: (res) => {
          this.confirmDeleteOpen.set(false);
          void this.alertService.success(res.message || 'Company removed.');
          this.selectedId.set(null);
          this.showForm.set(false);
          this.profileForm = emptyProfile();
          this.loadCompanies(false);
        },
        error: () => {},
      });
  }

  saveSettings(): void {
    const id = this.selectedId();
    if (!id) return;

    this.saving.set(true);
    this.companiesService
      .saveSettings(id, this.settingsForm)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          this.settingsForm = { ...res.data };
          void this.alertService.success(res.message || 'Company settings saved.');
          this.loadCompanies();
        },
        error: () => {},
      });
  }

  saveGst(): void {
    const id = this.selectedId();
    if (!id) return;

    this.saving.set(true);
    this.companiesService
      .saveGst(id, this.gstForm)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          this.gstForm = { ...res.data };
          this.profileForm.gstNumber = res.data.gstin;
          void this.alertService.success(res.message || 'GST configuration saved.');
          this.loadCompanies();
        },
        error: () => {},
      });
  }

  saveFy(): void {
    const id = this.selectedId();
    if (!id) return;

    if (!this.fyForm.fyName.trim() || !this.fyForm.startDate || !this.fyForm.endDate) {
      void this.alertService.error(
        'Financial year name, start date, and end date are required.'
      );
      return;
    }

    if (this.fyForm.endDate <= this.fyForm.startDate) {
      void this.alertService.error('End date must be after start date.');
      return;
    }

    this.saving.set(true);
    const fyId = this.editingFyId();
    const request$ = fyId
      ? this.companiesService.updateFinancialYear(id, fyId, this.fyForm)
      : this.companiesService.addFinancialYear(id, this.fyForm);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (res) => {
        void this.alertService.success(res.message || 'Financial year saved.');
        this.resetFyForm();
        this.selectCompany(id);
        this.loadCompanies();
      },
      error: () => {},
    });
  }

  editFy(fy: CompanyFinancialYear): void {
    this.editingFyId.set(fy.fyId ?? null);
    this.fyForm = { ...fy };
  }

  resetFyForm(): void {
    this.editingFyId.set(null);
    this.fyForm = emptyFy();
  }

  deleteFy(fy: CompanyFinancialYear): void {
    if (!this.selectedId() || !fy.fyId) return;
    this.fyPendingDelete.set(fy);
  }

  cancelDeleteFy(): void {
    if (this.deleting()) return;
    this.fyPendingDelete.set(null);
  }

  confirmDeleteFy(): void {
    const id = this.selectedId();
    const fy = this.fyPendingDelete();
    if (!id || !fy?.fyId || this.deleting()) return;

    this.deleting.set(true);
    this.companiesService
      .deleteFinancialYear(id, fy.fyId)
      .pipe(finalize(() => this.deleting.set(false)))
      .subscribe({
        next: (res) => {
          this.fyPendingDelete.set(null);
          void this.alertService.success(res.message || 'Financial year removed.');
          this.selectCompany(id);
          this.loadCompanies();
        },
        error: () => {},
      });
  }

  private applyDetail(detail: CompanyDetail): void {
    this.profileForm = { ...detail.company };
    this.settingsForm = { ...detail.settings };
    this.gstForm = { ...detail.gst };
    this.financialYears.set(detail.financialYears || []);
  }
}
