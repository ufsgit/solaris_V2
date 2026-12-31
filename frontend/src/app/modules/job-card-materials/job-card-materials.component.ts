import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  JobCardMaterial,
  SaveJobCardMaterialPayload,
} from '../../models/job-card-material.model';
import { AlertService } from '../../services/alert.service';
import { JobCardMaterialService } from '../../services/job-card-material.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import {
  DataTableComponent,
  TableColumn,
} from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { JobCardMaterialModalComponent } from './job-card-material-modal/job-card-material-modal.component';

@Component({
  selector: 'app-job-card-materials',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    DataTableComponent,
    DebouncedSearchComponent,
    DropdownComponent,
    ActionButtonComponent,
    ConfirmModalComponent,
    JobCardMaterialModalComponent,
  ],
  templateUrl: './job-card-materials.component.html',
  styleUrl: './job-card-materials.component.scss',
})
export class JobCardMaterialsComponent implements OnInit {
  private readonly materialService = inject(JobCardMaterialService);
  private readonly alertService = inject(AlertService);

  readonly activeOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Status' },
    { id: 1, label: 'Active' },
    { id: 2, label: 'Inactive' },
  ];

  readonly materials = signal<JobCardMaterial[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly activeFilter = signal('all');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingMaterial = signal<JobCardMaterial | null>(null);
  readonly deletingMaterial = signal<JobCardMaterial | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'jobCardDisplay', label: 'Job Card' },
    { key: 'itemDisplay', label: 'Item' },
    { key: 'qtyDisplay', label: 'Qty Used' },
    { key: 'unitPriceDisplay', label: 'Unit Price' },
    { key: 'totalCostDisplay', label: 'Total Cost' },
    { key: 'activeLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.materials().map((m, idx) => ({
      ...m,
      rowNo: start + idx + 1,
      jobCardDisplay: m.jobCardNo || `JC #${m.jobCardId}`,
      itemDisplay: m.itemName
        ? m.itemSku
          ? `${m.itemName} (${m.itemSku})`
          : m.itemName
        : `Item #${m.itemId}`,
      qtyDisplay: m.itemUnit ? `${Number(m.qtyUsed).toFixed(3)} ${m.itemUnit}` : Number(m.qtyUsed).toFixed(3),
      unitPriceDisplay: Number(m.unitPrice ?? 0).toFixed(2),
      totalCostDisplay: Number(m.totalCost ?? 0).toFixed(2),
      activeLabel: m.isActive ? 'Active' : 'Inactive',
      activeLabelVariant: m.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedActiveItems(): SingleDropdownOption[] {
    const current = this.activeFilter();
    if (current === 'active') return [this.activeOptions[1]];
    if (current === 'inactive') return [this.activeOptions[2]];
    return [this.activeOptions[0]];
  }

  ngOnInit(): void {
    this.loadMaterials();
  }

  loadMaterials(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.materialService
      .getJobCardMaterials({
        search: this.search(),
        active: this.activeFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          const list = res?.data || [];
          this.materials.set(list);
          this.total.set(res?.pagination?.total ?? list.length);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.message || 'Failed to load job card materials.');
        },
      });
  }

  onSearchChange(term: string): void {
    this.search.set(term);
    this.page.set(1);
    this.loadMaterials();
  }

  onActiveDropdownChange(items: SingleDropdownOption[]): void {
    const selectedId = Number(items?.[0]?.id ?? 0);
    this.activeFilter.set(
      selectedId === 1 ? 'active' : selectedId === 2 ? 'inactive' : 'all'
    );
    this.page.set(1);
    this.loadMaterials();
  }

  goToPage(nextPage: number): void {
    this.page.set(nextPage);
    this.loadMaterials();
  }

  openAddModal(): void {
    this.editingMaterial.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: Record<string, unknown>): void {
    const item = this.materials().find((m) => m.id === Number(row['id'])) || null;
    this.editingMaterial.set(item);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingMaterial.set(null);
  }

  saveMaterial(payload: SaveJobCardMaterialPayload): void {
    if (this.saving()) return;
    this.saving.set(true);
    const current = this.editingMaterial();
    const req$ = current
      ? this.materialService.updateJobCardMaterial(current.id, payload)
      : this.materialService.createJobCardMaterial(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.closeModal();
        this.alertService.success(
          current
            ? 'Job card material updated successfully.'
            : 'Job card material added successfully.'
        );
        this.loadMaterials();
      },
      error: (err) => {
        this.alertService.error(err?.error?.message || 'Failed to save job card material.');
      },
    });
  }

  confirmDelete(row: Record<string, unknown>): void {
    const item = this.materials().find((m) => m.id === Number(row['id'])) || null;
    this.deletingMaterial.set(item);
  }

  cancelDelete(): void {
    this.deletingMaterial.set(null);
  }

  executeDelete(): void {
    const target = this.deletingMaterial();
    if (!target) return;
    this.saving.set(true);
    this.materialService
      .deleteJobCardMaterial(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingMaterial.set(null);
          this.alertService.success('Job card material deleted successfully.');
          this.loadMaterials();
        },
        error: (err) => {
          this.alertService.error(err?.error?.message || 'Failed to delete job card material.');
        },
      });
  }
}
