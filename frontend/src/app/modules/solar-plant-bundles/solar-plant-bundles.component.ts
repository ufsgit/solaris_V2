import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  SaveSolarPlantBundlePayload,
  SolarPlantBundle,
} from '../../models/solar-plant-bundle.model';
import { AlertService } from '../../services/alert.service';
import { SolarPlantBundleService } from '../../services/solar-plant-bundle.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { SolarPlantBundleModalComponent } from './solar-plant-bundle-modal/solar-plant-bundle-modal.component';

@Component({
  selector: 'app-solar-plant-bundles',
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
    SolarPlantBundleModalComponent,
  ],
  templateUrl: './solar-plant-bundles.component.html',
  styleUrl: './solar-plant-bundles.component.scss',
})
export class SolarPlantBundlesComponent implements OnInit {
  private readonly bundlesService = inject(SolarPlantBundleService);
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

  readonly bundles = signal<SolarPlantBundle[]>([]);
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
  readonly editingBundle = signal<SolarPlantBundle | null>(null);
  readonly deletingBundle = signal<SolarPlantBundle | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'bundleName', label: 'Bundle Name' },
    { key: 'companyName', label: 'Company Name' },
    { key: 'capacityKw', label: 'Capacity (kW)' },
    { key: 'totalCost', label: 'Total Cost' },
    { key: 'statusLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.bundles().map((b, idx) => ({
      ...b,
      rowNo: start + idx + 1,
      statusLabel: b.isActive ? 'Active' : 'Inactive',
      statusLabelVariant: b.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    const id = current === 'active' ? 1 : current === 'inactive' ? 2 : 0;
    return this.statusOptions.filter((o) => o.id === id);
  }

  ngOnInit(): void {
    this.loadBundles();
  }

  loadBundles(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.bundlesService
      .getBundles({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.bundles.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load solar plant bundles.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadBundles();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.statusFilter.set(this.statusIdMap[id] ?? 'all');
    this.page.set(1);
    this.loadBundles();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadBundles();
  }

  openAddModal(): void {
    this.editingBundle.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: SolarPlantBundle): void {
    this.editingBundle.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingBundle.set(null);
  }

  saveBundle(payload: SaveSolarPlantBundlePayload): void {
    const editing = this.editingBundle();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.bundlesService.updateBundle(editing.id, payload)
      : this.bundlesService.createBundle(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingBundle.set(null);
        void this.alertService.success(
          editing ? 'Bundle updated.' : 'Bundle created.'
        );
        this.loadBundles();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save bundle.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: SolarPlantBundle): void {
    this.deletingBundle.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingBundle.set(null);
  }

  executeDelete(): void {
    const target = this.deletingBundle();
    if (!target) return;
    this.saving.set(true);

    this.bundlesService
      .deleteBundle(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingBundle.set(null);
          void this.alertService.success('Bundle deleted.');
          this.loadBundles();
        },
        error: () => {
          this.deletingBundle.set(null);
          this.errorMessage.set('Failed to delete bundle.');
        },
      });
  }
}
