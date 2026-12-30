import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { DataTableComponent } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { PageInitionComponent } from '../../shared/components/page-inition/page-inition.component';
import {
  ItemCompanyOption,
  ItemSavePayload,
  ManagedItem,
} from '../../models/item.model';
import { AlertService } from '../../services/alert.service';
import { ItemCategoryService } from '../../services/item-category.service';
import { ItemService } from '../../services/item.service';

interface ItemFormModel {
  companyId: number | null;
  categoryId: number | null;
  sku: string;
  name: string;
  unit: string;
  hsnCode: string;
  gstRate: number;
  purchasePrice: number;
  sellingPrice: number;
  isBundle: boolean;
  isActive: boolean;
}

@Component({
  selector: 'app-item-management',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    ActionButtonComponent,
    DataTableComponent,
    DebouncedSearchComponent,
    DropdownComponent,
    PageInitionComponent,
  ],
  templateUrl: './item-management.component.html',
  styleUrl: './item-management.component.scss',
})
export class ItemManagementComponent implements OnInit {
  private readonly alertService = inject(AlertService);
  private readonly itemCategoryService = inject(ItemCategoryService);
  private readonly itemService = inject(ItemService);

  readonly items = signal<ManagedItem[]>([]);
  readonly companies = signal<ItemCompanyOption[]>([]);
  readonly categoryOptions = signal<SingleDropdownOption[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly togglingItemId = signal<number | null>(null);

  readonly searchQuery = signal('');
  readonly selectedStatus = signal<'All' | 'Active' | 'Inactive'>('All');
  readonly selectedCompany = signal<string>('All');
  readonly selectedCompanyFilterItems = signal<SingleDropdownOption[]>([]);
  selectedFormCompanyItems: SingleDropdownOption[] = [];
  selectedFormCategoryItems: SingleDropdownOption[] = [];

  readonly currentPage = signal(1);
  readonly pageSizeOptions = [5, 10, 20, 50];
  readonly pageSize = signal(10);

  readonly isModalOpen = signal(false);
  readonly editingItemId = signal<number | null>(null);
  readonly formSubmitted = signal(false);
  formModel: ItemFormModel = this.createEmptyForm();

  readonly itemPendingDelete = signal<ManagedItem | null>(null);

  readonly totalItemsCount = computed(() => this.items().length);
  readonly activeItemsCount = computed(
    () => this.items().filter((item) => item.isActive).length
  );
  readonly inactiveItemsCount = computed(
    () => this.items().filter((item) => !item.isActive).length
  );

  readonly filteredItems = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const status = this.selectedStatus();
    const company = this.selectedCompany();

    return this.items().filter((item) => {
      if (status === 'Active' && !item.isActive) return false;
      if (status === 'Inactive' && item.isActive) return false;
      if (company !== 'All' && String(item.companyId) !== company) return false;
      if (!query) return true;

      return (
        item.name.toLowerCase().includes(query) ||
        item.sku.toLowerCase().includes(query) ||
        item.unit.toLowerCase().includes(query) ||
        item.hsnCode.toLowerCase().includes(query) ||
        item.companyName.toLowerCase().includes(query)
      );
    });
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredItems().length / this.pageSize()))
  );

  readonly pagedItems = computed(() => {
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize();
    return this.filteredItems().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    this.loadCompanies();
    this.loadCategories();
    this.loadItems();
  }

  loadCompanies(): void {
    this.itemService.getCompanies().subscribe({
      next: (companies) => this.companies.set(companies),
      error: () => this.alertService.error('Failed to load companies.'),
    });
  }

  loadCategories(): void {
    this.itemCategoryService.getItemCategories({ status: 'active', limit: 200 }).subscribe({
      next: (res) => {
        const list = res.data ?? [];
        this.categoryOptions.set(
          list.map((cat) => ({
            id: cat.id,
            label: cat.name,
          }))
        );
      },
      error: () => this.alertService.error('Failed to load item categories.'),
    });
  }

  loadItems(): void {
    this.loading.set(true);
    this.itemService
      .getItems()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (items) => this.items.set(items),
        error: () => this.alertService.error('Failed to load items.'),
      });
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1);
  }

  onCompanyFilterDropdownChange(selected: SingleDropdownOption[]): void {
    this.selectedCompanyFilterItems.set(selected);
    const first = selected[0];
    this.selectedCompany.set(first ? String(first.id) : 'All');
    this.currentPage.set(1);
  }

  onFormCompanyDropdownChange(selected: SingleDropdownOption[]): void {
    this.selectedFormCompanyItems = selected;
    const first = selected[0];
    this.formModel.companyId = first ? Number(first.id) : null;
  }

  onFormCategoryDropdownChange(selected: SingleDropdownOption[]): void {
    this.selectedFormCategoryItems = selected;
    const first = selected[0];
    this.formModel.categoryId = first ? Number(first.id) : null;
  }

  onStatusFilterChange(status: 'All' | 'Active' | 'Inactive'): void {
    this.selectedStatus.set(status);
    this.currentPage.set(1);
  }

  onPageChange(page: number): void {
    this.currentPage.set(page);
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
  }

  openAddModal(): void {
    this.editingItemId.set(null);
    this.formSubmitted.set(false);
    this.formModel = this.createEmptyForm();
    this.selectedFormCompanyItems = [];
    this.selectedFormCategoryItems = [];
    this.isModalOpen.set(true);
  }

  openEditModal(item: ManagedItem): void {
    this.editingItemId.set(item.id);
    this.formSubmitted.set(false);
    this.formModel = {
      companyId: item.companyId,
      categoryId: item.categoryId,
      sku: item.sku,
      name: item.name,
      unit: item.unit,
      hsnCode: item.hsnCode,
      gstRate: item.gstRate,
      purchasePrice: item.purchasePrice,
      sellingPrice: item.sellingPrice,
      isBundle: item.isBundle,
      isActive: item.isActive,
    };
    this.selectedFormCompanyItems = item.companyId
      ? [{ id: item.companyId, label: item.companyName || `Company #${item.companyId}` }]
      : [];
    const matchedCategory = item.categoryId
      ? this.categoryOptions().find((opt) => Number(opt.id) === item.categoryId)
      : undefined;
    this.selectedFormCategoryItems = item.categoryId
      ? [matchedCategory ?? { id: item.categoryId, label: `Category #${item.categoryId}` }]
      : [];
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.isModalOpen.set(false);
  }

  saveItem(): void {
    this.formSubmitted.set(true);
    if (
      !this.formModel.companyId ||
      !this.formModel.sku.trim() ||
      !this.formModel.name.trim() ||
      !this.formModel.unit.trim()
    ) {
      this.alertService.error('Please fill all required fields.');
      return;
    }

    const payload: ItemSavePayload = {
      companyId: Number(this.formModel.companyId),
      categoryId:
        this.formModel.categoryId !== null && this.formModel.categoryId !== undefined
          ? Number(this.formModel.categoryId)
          : null,
      categoryName: this.selectedFormCategoryItems[0]?.label ?? null,
      sku: this.formModel.sku.trim(),
      name: this.formModel.name.trim(),
      unit: this.formModel.unit.trim(),
      hsnCode: this.formModel.hsnCode.trim(),
      gstRate: Number(this.formModel.gstRate ?? 0),
      purchasePrice: Number(this.formModel.purchasePrice ?? 0),
      sellingPrice: Number(this.formModel.sellingPrice ?? 0),
      isBundle: Boolean(this.formModel.isBundle),
      isActive: Boolean(this.formModel.isActive),
    };

    const editingId = this.editingItemId();
    this.saving.set(true);

    const request$ = editingId
      ? this.itemService.updateItem(editingId, payload)
      : this.itemService.createItem(payload);

    request$
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          this.alertService.success(
            res.message || (editingId ? 'Item updated successfully.' : 'Item added successfully.')
          );
          this.isModalOpen.set(false);
          this.loadItems();
        },
        error: (err) => {
          this.alertService.error(err?.error?.message || 'Failed to save item.');
        },
      });
  }

  toggleItemStatus(item: ManagedItem): void {
    this.togglingItemId.set(item.id);
    this.itemService
      .updateItemStatus(item.id, !item.isActive)
      .pipe(finalize(() => this.togglingItemId.set(null)))
      .subscribe({
        next: (res) => {
          this.alertService.success(res.message || 'Item status updated.');
          this.loadItems();
        },
        error: (err) => {
          this.alertService.error(err?.error?.message || 'Failed to update item status.');
        },
      });
  }

  confirmDelete(item: ManagedItem): void {
    this.itemPendingDelete.set(item);
  }

  cancelDelete(): void {
    this.itemPendingDelete.set(null);
  }

  deleteItem(): void {
    const item = this.itemPendingDelete();
    if (!item) return;

    this.itemService.deleteItem(item.id).subscribe({
      next: (res) => {
        this.alertService.success(res.message || 'Item deleted successfully.');
        this.itemPendingDelete.set(null);
        this.loadItems();
      },
      error: (err) => {
        this.alertService.error(err?.error?.message || 'Failed to delete item.');
      },
    });
  }

  private createEmptyForm(): ItemFormModel {
    return {
      companyId: null,
      categoryId: null,
      sku: '',
      name: '',
      unit: '',
      hsnCode: '',
      gstRate: 0,
      purchasePrice: 0,
      sellingPrice: 0,
      isBundle: false,
      isActive: true,
    };
  }
}
