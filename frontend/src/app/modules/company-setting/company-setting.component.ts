import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { CompanySetting, SaveCompanySettingPayload } from '../../models/company-setting.model';
import { AlertService } from '../../services/alert.service';
import { CompanySettingService } from '../../services/company-setting.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { CompanySettingModalComponent } from './company-setting-modal/company-setting-modal.component';

const MONTH_NAMES = [
  '',
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

@Component({
  selector: 'app-company-setting',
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
    CompanySettingModalComponent,
  ],
  templateUrl: './company-setting.component.html',
  styleUrl: './company-setting.component.scss',
})
export class CompanySettingComponent implements OnInit {
  private readonly companySettingService = inject(CompanySettingService);
  private readonly alertService = inject(AlertService);

  readonly statusOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Status' },
    { id: 1, label: 'Active' },
    { id: 2, label: 'Inactive' },
  ];

  private readonly statusIdMap: Record<number, 'all' | 'active' | 'inactive'> = {
    0: 'all',
    1: 'active',
    2: 'inactive',
  };

  readonly companySettings = signal<CompanySetting[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingCompanySetting = signal<CompanySetting | null>(null);
  readonly deletingCompanySetting = signal<CompanySetting | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'companyId', label: 'Company ID' },
    { key: 'gstDisplay', label: 'GST Number' },
    { key: 'stateDisplay', label: 'State Code' },
    { key: 'fyPeriod', label: 'FY Period' },
    { key: 'currencyDisplay', label: 'Currency' },
    { key: 'statusLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.companySettings().map((cs, idx) => ({
      ...cs,
      rowNo: start + idx + 1,
      gstDisplay: cs.gstNumber || '—',
      stateDisplay: cs.stateCode || '—',
      fyPeriod: this.formatFyPeriod(cs.fyStartMonth, cs.fyEndMonth),
      currencyDisplay: cs.currency || '—',
      statusLabel: cs.isActive ? 'Active' : 'Inactive',
      statusLabelVariant: cs.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    const id = current === 'active' ? 1 : current === 'inactive' ? 2 : 0;
    return this.statusOptions.filter((o) => o.id === id);
  }

  ngOnInit(): void {
    this.loadCompanySettings();
  }

  loadCompanySettings(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.companySettingService
      .getCompanySettings({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.companySettings.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load company settings.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadCompanySettings();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.statusFilter.set(this.statusIdMap[id] ?? 'all');
    this.page.set(1);
    this.loadCompanySettings();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadCompanySettings();
  }

  openAddModal(): void {
    this.editingCompanySetting.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: CompanySetting): void {
    this.editingCompanySetting.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingCompanySetting.set(null);
  }

  saveCompanySetting(payload: SaveCompanySettingPayload): void {
    const editing = this.editingCompanySetting();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.companySettingService.updateCompanySetting(editing.id, payload)
      : this.companySettingService.createCompanySetting(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingCompanySetting.set(null);
        void this.alertService.success(
          editing ? 'Company setting updated.' : 'Company setting created.'
        );
        this.loadCompanySettings();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save company setting.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: CompanySetting): void {
    this.deletingCompanySetting.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingCompanySetting.set(null);
  }

  executeDelete(): void {
    const target = this.deletingCompanySetting();
    if (!target) return;
    this.saving.set(true);

    this.companySettingService
      .deleteCompanySetting(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingCompanySetting.set(null);
          void this.alertService.success('Company setting deleted.');
          this.loadCompanySettings();
        },
        error: () => {
          this.deletingCompanySetting.set(null);
          this.errorMessage.set('Failed to delete company setting.');
        },
      });
  }

  private formatFyPeriod(start: number | null, end: number | null): string {
    if (!start && !end) return '—';
    const s = start ? MONTH_NAMES[start] || String(start) : '?';
    const e = end ? MONTH_NAMES[end] || String(end) : '?';
    return `${s} – ${e}`;
  }
}
