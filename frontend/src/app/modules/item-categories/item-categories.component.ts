import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { ItemCategory, SaveItemCategoryPayload } from '../../models/item-category.model';
import { ItemCategoryService } from '../../services/item-category.service';
import { ItemCategoryModalComponent } from './item-category-modal/item-category-modal.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import {
  DataTableComponent,
  TableColumn,
} from '../../shared/components/data-table/data-table.component';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';

@Component({
  selector: 'app-item-categories',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    ItemCategoryModalComponent,
    DebouncedSearchComponent,
    ConfirmModalComponent,
    DataTableComponent,
    DropdownComponent,
    ActionButtonComponent,
  ],
  templateUrl: './item-categories.component.html',
  styleUrl: './item-categories.component.scss',
})
export class ItemCategoriesComponent implements OnInit {
  private readonly itemCategoryService = inject(ItemCategoryService);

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

  readonly categories = signal<ItemCategory[]>([]);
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
    { key: 'id', label: 'ID' },
    { key: 'name', label: 'Name' },
    { key: 'statusLabel', label: 'Status' },
  ];

  readonly tableRows = computed(() =>
    this.categories().map((c) => ({
      ...c,
      statusLabel: c.isActive ? 'Active' : 'Inactive',
    }))
  );

  readonly modalOpen = signal(false);
  readonly editingCategory = signal<ItemCategory | null>(null);
  readonly deletingCategory = signal<ItemCategory | null>(null);

  ngOnInit(): void {
    this.loadItemCategories();
  }

  loadItemCategories(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.itemCategoryService
      .getItemCategories({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.categories.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load item categories.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadItemCategories();
  }

  onStatusChange(value: 'all' | 'active' | 'inactive'): void {
    this.statusFilter.set(value);
    this.page.set(1);
    this.loadItemCategories();
  }

  goToPage(nextPage: number): void {
    if (nextPage < 1 || nextPage > this.totalPages()) return;
    this.page.set(nextPage);
    this.loadItemCategories();
  }

  openAddModal(): void {
    this.editingCategory.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(category: ItemCategory): void {
    this.editingCategory.set(category);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingCategory.set(null);
  }

  saveItemCategory(payload: SaveItemCategoryPayload): void {
    this.saving.set(true);
    this.errorMessage.set(null);
    const current = this.editingCategory();
    const req$ = current
      ? this.itemCategoryService.updateItemCategory(current.id, payload)
      : this.itemCategoryService.createItemCategory(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.closeModal();
        this.loadItemCategories();
      },
      error: (err) =>
        this.errorMessage.set(err?.error?.message || 'Failed to save item category.'),
    });
  }

  deleteItemCategory(category: ItemCategory): void {
    this.deletingCategory.set(category);
  }

  cancelDelete(): void {
    this.deletingCategory.set(null);
  }

  confirmDelete(): void {
    const category = this.deletingCategory();
    if (!category) return;

    this.saving.set(true);
    this.itemCategoryService
      .deleteItemCategory(category.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingCategory.set(null);
          this.loadItemCategories();
        },
        error: () => this.errorMessage.set('Failed to delete item category.'),
      });
  }
}
