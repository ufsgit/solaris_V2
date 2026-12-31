import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { ItemMedia, SaveItemMediaPayload } from '../../models/item-media.model';
import { AlertService } from '../../services/alert.service';
import { ItemMediaService } from '../../services/item-media.service';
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
import { ItemMediaModalComponent } from './item-media-modal/item-media-modal.component';

@Component({
  selector: 'app-item-media',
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
    ItemMediaModalComponent,
  ],
  templateUrl: './item-media.component.html',
  styleUrl: './item-media.component.scss',
})
export class ItemMediaComponent implements OnInit {
  private readonly itemMediaService = inject(ItemMediaService);
  private readonly alertService = inject(AlertService);

  readonly mediaTypeOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Types' },
    { id: 1, label: 'image' },
    { id: 2, label: 'doc' },
  ];

  readonly mediaList = signal<ItemMedia[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly mediaTypeFilter = signal('ALL');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingMedia = signal<ItemMedia | null>(null);
  readonly deletingMedia = signal<ItemMedia | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'itemDisplay', label: 'Item' },
    { key: 'mediaType', label: 'Type', type: 'badge' },
    { key: 'fileUrlDisplay', label: 'File URL' },
    { key: 'primaryLabel', label: 'Primary', type: 'badge' },
    { key: 'sortOrder', label: 'Sort Order' },
    { key: 'activeLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.mediaList().map((m, idx) => ({
      ...m,
      rowNo: start + idx + 1,
      itemDisplay: m.itemName
        ? m.itemSku
          ? `${m.itemName} (${m.itemSku})`
          : m.itemName
        : `Item #${m.itemId}`,
      mediaTypeVariant: m.mediaType === 'image' ? 'info' : 'warning',
      fileUrlDisplay:
        m.fileUrl && m.fileUrl.length > 55
          ? m.fileUrl.slice(0, 55) + '…'
          : m.fileUrl || '—',
      primaryLabel: m.isPrimary ? 'Primary' : 'Secondary',
      primaryLabelVariant: m.isPrimary ? 'success' : 'neutral',
      activeLabel: m.isActive ? 'Active' : 'Inactive',
      activeLabelVariant: m.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedMediaTypeItems(): SingleDropdownOption[] {
    const current = this.mediaTypeFilter();
    if (current === 'ALL') return [this.mediaTypeOptions[0]];
    return this.mediaTypeOptions.filter((o) => o.label === current);
  }

  ngOnInit(): void {
    this.loadItemMedia();
  }

  loadItemMedia(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.itemMediaService
      .getItemMedia({
        search: this.search(),
        mediaType: this.mediaTypeFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          const list = res?.data || [];
          this.mediaList.set(list);
          this.total.set(res?.pagination?.total ?? list.length);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.message || 'Failed to load item media.');
        },
      });
  }

  onSearchChange(term: string): void {
    this.search.set(term);
    this.page.set(1);
    this.loadItemMedia();
  }

  onMediaTypeDropdownChange(items: SingleDropdownOption[]): void {
    const selected = items?.[0];
    this.mediaTypeFilter.set(
      !selected || Number(selected.id) === 0 ? 'ALL' : selected.label
    );
    this.page.set(1);
    this.loadItemMedia();
  }

  goToPage(nextPage: number): void {
    this.page.set(nextPage);
    this.loadItemMedia();
  }

  openAddModal(): void {
    this.editingMedia.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: Record<string, unknown>): void {
    const item = this.mediaList().find((m) => m.id === Number(row['id'])) || null;
    this.editingMedia.set(item);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingMedia.set(null);
  }

  saveMedia(payload: SaveItemMediaPayload): void {
    if (this.saving()) return;
    this.saving.set(true);
    const current = this.editingMedia();
    const req$ = current
      ? this.itemMediaService.updateItemMedia(current.id, payload)
      : this.itemMediaService.createItemMedia(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.closeModal();
        this.alertService.success(
          current ? 'Item media updated successfully.' : 'Item media added successfully.'
        );
        this.loadItemMedia();
      },
      error: (err) => {
        this.alertService.error(err?.error?.message || 'Failed to save item media.');
      },
    });
  }

  confirmDelete(row: Record<string, unknown>): void {
    const item = this.mediaList().find((m) => m.id === Number(row['id'])) || null;
    this.deletingMedia.set(item);
  }

  cancelDelete(): void {
    this.deletingMedia.set(null);
  }

  executeDelete(): void {
    const target = this.deletingMedia();
    if (!target) return;
    this.saving.set(true);
    this.itemMediaService
      .deleteItemMedia(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingMedia.set(null);
          this.alertService.success('Item media deleted successfully.');
          this.loadItemMedia();
        },
        error: (err) => {
          this.alertService.error(err?.error?.message || 'Failed to delete item media.');
        },
      });
  }
}
