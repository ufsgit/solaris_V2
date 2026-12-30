import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { BomHeader, SaveBomHeaderPayload } from '../../models/bom-header.model';
import { AlertService } from '../../services/alert.service';
import { BomHeaderService } from '../../services/bom-header.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { BomHeaderModalComponent } from './bom-header-modal/bom-header-modal.component';

@Component({
  selector: 'app-bom-headers',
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
    BomHeaderModalComponent,
  ],
  templateUrl: './bom-headers.component.html',
  styleUrl: './bom-headers.component.scss',
})
export class BomHeadersComponent implements OnInit {
  private readonly bomHeaderService = inject(BomHeaderService);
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

  readonly bomHeaders = signal<BomHeader[]>([]);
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
  readonly editingBomHeader = signal<BomHeader | null>(null);
  readonly deletingBomHeader = signal<BomHeader | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'bomName', label: 'BOM Name' },
    { key: 'version', label: 'Version' },
    { key: 'companyId', label: 'Company ID' },
    { key: 'finishedItemDisplay', label: 'Finished Item' },
    { key: 'statusLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.bomHeaders().map((bh, idx) => ({
      ...bh,
      rowNo: start + idx + 1,
      finishedItemDisplay: bh.finishedItemName || `#${bh.finishedItemId}`,
      statusLabel: bh.isActive ? 'Active' : 'Inactive',
      statusLabelVariant: bh.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    const id = current === 'active' ? 1 : current === 'inactive' ? 2 : 0;
    return this.statusOptions.filter((o) => o.id === id);
  }

  ngOnInit(): void {
    this.loadBomHeaders();
  }

  loadBomHeaders(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.bomHeaderService
      .getBomHeaders({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.bomHeaders.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load BOM headers.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadBomHeaders();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.statusFilter.set(this.statusIdMap[id] ?? 'all');
    this.page.set(1);
    this.loadBomHeaders();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadBomHeaders();
  }

  openAddModal(): void {
    this.editingBomHeader.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: BomHeader): void {
    this.editingBomHeader.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingBomHeader.set(null);
  }

  saveBomHeader(payload: SaveBomHeaderPayload): void {
    const editing = this.editingBomHeader();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.bomHeaderService.updateBomHeader(editing.id, payload)
      : this.bomHeaderService.createBomHeader(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingBomHeader.set(null);
        void this.alertService.success(
          editing ? 'BOM header updated.' : 'BOM header created.'
        );
        this.loadBomHeaders();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save BOM header.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: BomHeader): void {
    this.deletingBomHeader.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingBomHeader.set(null);
  }

  executeDelete(): void {
    const target = this.deletingBomHeader();
    if (!target) return;
    this.saving.set(true);

    this.bomHeaderService
      .deleteBomHeader(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingBomHeader.set(null);
          void this.alertService.success('BOM header deleted.');
          this.loadBomHeaders();
        },
        error: () => {
          this.deletingBomHeader.set(null);
          this.errorMessage.set('Failed to delete BOM header.');
        },
      });
  }
}
