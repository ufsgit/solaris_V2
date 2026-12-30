import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { BomItem, SaveBomItemPayload } from '../../models/bom-item.model';
import { AlertService } from '../../services/alert.service';
import { BomItemService } from '../../services/bom-item.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { BomItemModalComponent } from './bom-item-modal/bom-item-modal.component';

@Component({
  selector: 'app-bom-items',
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
    BomItemModalComponent,
  ],
  templateUrl: './bom-items.component.html',
  styleUrl: './bom-items.component.scss',
})
export class BomItemsComponent implements OnInit {
  private readonly bomItemService = inject(BomItemService);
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

  readonly bomItems = signal<BomItem[]>([]);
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
  readonly editingBomItem = signal<BomItem | null>(null);
  readonly deletingBomItem = signal<BomItem | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'bomDisplay', label: 'BOM' },
    { key: 'rawItemDisplay', label: 'Raw Item Name' },
    { key: 'qtyRequired', label: 'Qty Required' },
    { key: 'unit', label: 'Unit' },
    { key: 'statusLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.bomItems().map((bi, idx) => ({
      ...bi,
      rowNo: start + idx + 1,
      bomDisplay: bi.bomName || `#${bi.bomId}`,
      rawItemDisplay: bi.rawItemName || `#${bi.rawItemId}`,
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
    this.loadBomItems();
  }

  loadBomItems(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.bomItemService
      .getBomItems({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.bomItems.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load BOM items.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadBomItems();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.statusFilter.set(this.statusIdMap[id] ?? 'all');
    this.page.set(1);
    this.loadBomItems();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadBomItems();
  }

  openAddModal(): void {
    this.editingBomItem.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: BomItem): void {
    this.editingBomItem.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingBomItem.set(null);
  }

  saveBomItem(payload: SaveBomItemPayload): void {
    const editing = this.editingBomItem();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.bomItemService.updateBomItem(editing.id, payload)
      : this.bomItemService.createBomItem(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingBomItem.set(null);
        void this.alertService.success(
          editing ? 'BOM item updated.' : 'BOM item created.'
        );
        this.loadBomItems();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save BOM item.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: BomItem): void {
    this.deletingBomItem.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingBomItem.set(null);
  }

  executeDelete(): void {
    const target = this.deletingBomItem();
    if (!target) return;
    this.saving.set(true);

    this.bomItemService
      .deleteBomItem(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingBomItem.set(null);
          void this.alertService.success('BOM item deleted.');
          this.loadBomItems();
        },
        error: () => {
          this.deletingBomItem.set(null);
          this.errorMessage.set('Failed to delete BOM item.');
        },
      });
  }
}
