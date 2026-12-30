import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  SaveSolarBundleItemPayload,
  SolarBundleItem,
} from '../../models/solar-bundle-item.model';
import { AlertService } from '../../services/alert.service';
import { SolarBundleItemService } from '../../services/solar-bundle-item.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { SolarBundleItemModalComponent } from './solar-bundle-item-modal/solar-bundle-item-modal.component';

@Component({
  selector: 'app-solar-bundle-items',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    ActionButtonComponent,
    ConfirmModalComponent,
    DataTableComponent,
    DropdownComponent,
    SolarBundleItemModalComponent,
  ],
  templateUrl: './solar-bundle-items.component.html',
  styleUrl: './solar-bundle-items.component.scss',
})
export class SolarBundleItemsComponent implements OnInit {
  private readonly bundleItemsService = inject(SolarBundleItemService);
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

  readonly bundleItems = signal<SolarBundleItem[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingBundleItem = signal<SolarBundleItem | null>(null);
  readonly deletingBundleItem = signal<SolarBundleItem | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'bundleId', label: 'Bundle ID' },
    { key: 'itemId', label: 'Item ID' },
    { key: 'qty', label: 'Quantity' },
    { key: 'statusLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.bundleItems().map((bi, idx) => ({
      ...bi,
      rowNo: start + idx + 1,
      statusLabel: bi.isActive ? 'Active' : 'Inactive',
      statusLabelVariant: bi.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    const id = current === 'active' ? 1 : current === 'inactive' ? 2 : 0;
    return this.statusOptions.filter((o) => o.id === id);
  }

  ngOnInit(): void {
    this.loadBundleItems();
  }

  loadBundleItems(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.bundleItemsService
      .getBundleItems({
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.bundleItems.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load solar bundle items.'),
      });
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.statusFilter.set(this.statusIdMap[id] ?? 'all');
    this.page.set(1);
    this.loadBundleItems();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadBundleItems();
  }

  openAddModal(): void {
    this.editingBundleItem.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: SolarBundleItem): void {
    this.editingBundleItem.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingBundleItem.set(null);
  }

  saveBundleItem(payload: SaveSolarBundleItemPayload): void {
    const editing = this.editingBundleItem();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.bundleItemsService.updateBundleItem(editing.id, payload)
      : this.bundleItemsService.createBundleItem(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingBundleItem.set(null);
        void this.alertService.success(
          editing ? 'Bundle item updated.' : 'Bundle item created.'
        );
        this.loadBundleItems();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save bundle item.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: SolarBundleItem): void {
    this.deletingBundleItem.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingBundleItem.set(null);
  }

  executeDelete(): void {
    const target = this.deletingBundleItem();
    if (!target) return;
    this.saving.set(true);

    this.bundleItemsService
      .deleteBundleItem(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingBundleItem.set(null);
          void this.alertService.success('Bundle item deleted.');
          this.loadBundleItems();
        },
        error: () => {
          this.deletingBundleItem.set(null);
          this.errorMessage.set('Failed to delete bundle item.');
        },
      });
  }
}
