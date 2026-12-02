import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  AppNavItem,
  AppNavbarComponent,
} from '../../../../centralized/app-navbar.component';
import { AlertService } from '../../services/alert.service';
import {
  CompaniesService,
  CompanyDetail,
  CompanyFinancialYear,
  CompanyGstConfig,
  CompanyProfile,
  CompanySettings,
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
  imports: [CommonModule, FormsModule, AppNavbarComponent],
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
  readonly activeTab = signal<ConfigTab>('profile');
  readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');

  searchQuery = '';
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  profileForm: CompanyProfile = emptyProfile();
  settingsForm: CompanySettings = emptySettings();
  gstForm: CompanyGstConfig = emptyGst();
  financialYears = signal<CompanyFinancialYear[]>([]);
  fyForm: CompanyFinancialYear = emptyFy();
  editingFyId = signal<number | null>(null);

  readonly totalCount = computed(() => this.companies().length);
  readonly activeCount = computed(
    () => this.companies().filter((c) => c.isActive).length
  );
  readonly gstCount = computed(
    () => this.companies().filter((c) => c.gstEnabled || !!c.gstNumber).length
  );
  readonly fyTotalCount = computed(() =>
    this.companies().reduce((acc, c) => acc + c.fyCount, 0)
  );

  ngOnInit(): void {
    this.loadCompanies(true);
  }

  loadCompanies(autoSelectFirst = false): void {
    this.loading.set(true);
    this.companiesService
      .list(this.searchQuery, this.statusFilter())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (list) => {
          this.companies.set(list);
          if (autoSelectFirst && list.length > 0 && !this.selectedId() && !this.isCreating()) {
            this.selectCompany(list[0].companyId);
          }
        },
        error: () => {},
      });
  }

  onSearchChange(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.loadCompanies(), 300);
  }

  setStatusFilter(status: 'all' | 'active' | 'inactive'): void {
    if (this.statusFilter() === status) return;
    this.statusFilter.set(status);
    this.loadCompanies();
  }

  startCreate(): void {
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

  selectCompany(companyId: number): void {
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

  saveProfile(): void {
    if (!this.profileForm.companyName.trim() || !this.profileForm.companyCode.trim()) {
      void this.alertService.error('Company name and company code are required.');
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
        this.applyDetail(res.data);
        if (res.data.company.companyId) {
          this.selectedId.set(res.data.company.companyId);
        }
        this.loadCompanies();
      },
      error: () => {},
    });
  }

  deleteSelectedCompany(): void {
    const id = this.selectedId();
    if (!id) return;

    this.saving.set(true);
    this.companiesService
      .remove(id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          void this.alertService.success(res.message || 'Company removed.');
          this.selectedId.set(null);
          this.profileForm = emptyProfile();
          this.loadCompanies(true);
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
    const id = this.selectedId();
    if (!id || !fy.fyId) return;

    this.saving.set(true);
    this.companiesService
      .deleteFinancialYear(id, fy.fyId)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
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
