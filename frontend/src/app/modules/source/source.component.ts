import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { LeadSource, SaveSourcePayload } from '../../models/source.model';
import { SourceService } from '../../services/source.service';
import { SourceModalComponent } from './source-modal/source-modal.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';

@Component({
  selector: 'app-source',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    SourceModalComponent,
    DebouncedSearchComponent,
    ConfirmModalComponent,
    DataTableComponent,
    DropdownComponent,
    ActionButtonComponent,
  ],
  templateUrl: './source.component.html',
  styleUrl: './source.component.scss',
})
export class SourceComponent implements OnInit {
  private readonly sourceService = inject(SourceService);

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

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    const id = current === 'active' ? 1 : current === 'inactive' ? 2 : 0;
    return this.statusOptions.filter((o) => o.id === id);
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.onStatusChange(this.statusIdMap[id] ?? 'all');
  }

  readonly sources = signal<LeadSource[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly columns: TableColumn[] = [
    { key: 'sourceName', label: 'Source Name' },
    { key: 'sortOrder', label: 'Sort Order' },
    { key: 'statusLabel', label: 'Status' },
  ];

  readonly tableRows = computed(() =>
    this.sources().map((s) => ({
      ...s,
      statusLabel: s.isActive ? 'Active' : 'Inactive',
    }))
  );

  readonly modalOpen = signal(false);
  readonly editingSource = signal<LeadSource | null>(null);
  readonly deletingSource = signal<LeadSource | null>(null);

  ngOnInit(): void {
    this.loadSources();
  }

  loadSources(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.sourceService
      .getSources({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.sources.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load sources.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadSources();
  }

  onStatusChange(value: 'all' | 'active' | 'inactive'): void {
    this.statusFilter.set(value);
    this.page.set(1);
    this.loadSources();
  }

  goToPage(nextPage: number): void {
    if (nextPage < 1 || nextPage > this.totalPages()) return;
    this.page.set(nextPage);
    this.loadSources();
  }

  openAddModal(): void {
    this.editingSource.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(source: LeadSource): void {
    this.editingSource.set(source);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingSource.set(null);
  }

  saveSource(payload: SaveSourcePayload): void {
    this.saving.set(true);
    this.errorMessage.set(null);
    const current = this.editingSource();
    const req$ = current
      ? this.sourceService.updateSource(current.sourceId, payload)
      : this.sourceService.createSource(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.closeModal();
        this.loadSources();
      },
      error: (err) =>
        this.errorMessage.set(err?.error?.message || 'Failed to save source.'),
    });
  }

  deleteSource(source: LeadSource): void {
    this.deletingSource.set(source);
  }

  cancelDelete(): void {
    this.deletingSource.set(null);
  }

  confirmDelete(): void {
    const source = this.deletingSource();
    if (!source) return;

    this.saving.set(true);
    this.sourceService
      .deleteSource(source.sourceId)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingSource.set(null);
          this.loadSources();
        },
        error: () => this.errorMessage.set('Failed to delete source.'),
      });
  }
}
