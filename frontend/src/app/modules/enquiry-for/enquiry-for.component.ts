import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  DataTableComponent,
  TableColumn,
} from '../../shared/components/data-table/data-table.component';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { DropdownComponent, SingleDropdownOption } from '../../shared/components/dropdown/dropdown.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { finalize } from 'rxjs';
import { AlertService } from '../../services/alert.service';
import { EnquiryFor, EnquiryForService } from '../../services/enquiry-for.service';

@Component({
  selector: 'app-enquiry-for',
  standalone: true,
  imports: [FormsModule, AppNavbarComponent, DataTableComponent, ActionButtonComponent, DropdownComponent, ConfirmModalComponent],
  templateUrl: './enquiry-for.component.html',
  styleUrl: './enquiry-for.component.scss',
})
export class EnquiryForComponent implements OnInit {
  private readonly enquiryForService = inject(EnquiryForService);
  private readonly alertService = inject(AlertService);

  readonly columns: TableColumn[] = [
    { key: 'id', label: 'ID' },
    { key: 'name', label: 'Enquiry For' },
    { key: 'defaultLabel', label: 'Default', type: 'badge' },
  ];

  readonly enquiryForItems = signal<EnquiryFor[]>([]);
  readonly searchQuery = signal('');
  readonly defaultFilter = signal<'all' | 'default' | 'non-default'>('all');
  readonly defaultFilterOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All' },
    { id: 1, label: 'Default' },
    { id: 2, label: 'Non-Default' },
  ];
  readonly selectedDefaultFilterItems = computed<SingleDropdownOption[]>(() => {
    const id = this.defaultFilter() === 'default' ? 1 : this.defaultFilter() === 'non-default' ? 2 : 0;
    return [this.defaultFilterOptions[id]];
  });
  readonly currentPage = signal(1);
  readonly pageSize = signal(15);
  readonly totalRecords = signal(0);
  readonly totalPages = signal(1);
  readonly totalCount = computed(() => this.totalRecords() || this.enquiryForItems().length);
  readonly filteredItems = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const df = this.defaultFilter();
    return this.enquiryForItems()
      .filter((item) => {
        if (df === 'default' && !item.isDefault) return false;
        if (df === 'non-default' && item.isDefault) return false;
        if (!q) return true;
        return item.name.toLowerCase().includes(q) || String(item.id).includes(q);
      })
      .map((item) => ({
        ...item,
        defaultLabel: item.isDefault ? 'Default' : 'No',
        defaultLabelVariant: item.isDefault ? 'success' : 'danger',
      }));
  });

  readonly isModalOpen = signal(false);
  readonly formSubmitted = signal(false);
  readonly loading = signal(true);
  readonly loadError = signal(false);
  readonly saving = signal(false);
  readonly togglingId = signal<number | null>(null);
  readonly saveError = signal<string | null>(null);
  readonly editingItemId = signal<number | null>(null);
  readonly editingItemActive = signal(true);
  readonly itemPendingDelete = signal<EnquiryFor | null>(null);
  readonly deleteError = signal<string | null>(null);

  enquiryForName = '';

  ngOnInit(): void {
    this.loadEnquiryFor();
  }

  loadEnquiryFor(): void {
    this.loading.set(true);
    this.loadError.set(false);
    const df = this.defaultFilter();
    this.enquiryForService
      .getEnquiryFor({
        page: this.currentPage(),
        limit: this.pageSize(),
        search: this.searchQuery().trim() || undefined,
        isDefault: df === 'default' ? true : df === 'non-default' ? false : null,
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => {
          this.enquiryForItems.set(response.data ?? []);
          this.totalRecords.set(response.pagination?.total ?? response.data?.length ?? 0);
          this.totalPages.set(response.pagination?.totalPages ?? 1);
        },
        error: () => this.loadError.set(true),
      });
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1);
    this.loadEnquiryFor();
  }

  onDefaultFilterChange(value: 'all' | 'default' | 'non-default'): void {
    this.defaultFilter.set(value);
    this.currentPage.set(1);
    this.loadEnquiryFor();
  }

  onPageChange(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) return;
    this.currentPage.set(page);
    this.loadEnquiryFor();
  }

  enquiryForDefault = false;

  openAddModal(): void {
    this.editingItemId.set(null);
    this.editingItemActive.set(true);
    this.enquiryForName = '';
    this.enquiryForDefault = false;
    this.formSubmitted.set(false);
    this.saveError.set(null);
    this.isModalOpen.set(true);
  }

  openEditModal(item: EnquiryFor): void {
    this.editingItemId.set(item.id);
    this.editingItemActive.set(item.isActive ?? true);
    this.enquiryForName = item.name;
    this.enquiryForDefault = Boolean(item.isDefault);
    this.formSubmitted.set(false);
    this.saveError.set(null);
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) {
      return;
    }
    this.isModalOpen.set(false);
    this.formSubmitted.set(false);
  }

  toggleItemStatus(item: EnquiryFor): void {
    if (this.togglingId() === item.id) {
      return;
    }
    const nextActive = !item.isActive;
    this.togglingId.set(item.id);

    this.enquiryForService
      .updateEnquiryFor(item.id, item.name, nextActive, Boolean(item.isDefault))
      .pipe(finalize(() => this.togglingId.set(null)))
      .subscribe({
        next: (response) => {
          const updated = response.data ?? { ...item, isActive: nextActive };
          this.enquiryForItems.update((items) =>
            items.map((entry) => (entry.id === item.id ? updated : entry))
          );
          void this.alertService.success(
            `${updated.name} marked as ${updated.isActive ? 'Active' : 'Inactive'}.`
          );
        },
        error: () => {
          // Handled by ApiService
        },
      });
  }

  saveEnquiryFor(): void {
    this.formSubmitted.set(true);
    const name = this.enquiryForName.trim();
    if (!name || this.saving()) {
      return;
    }

    this.saveError.set(null);
    this.saving.set(true);
    const editingId = this.editingItemId();
    const isActive = editingId === null ? true : this.editingItemActive();
    const request =
      editingId === null
        ? this.enquiryForService.createEnquiryFor(name, isActive, this.enquiryForDefault)
        : this.enquiryForService.updateEnquiryFor(editingId, name, isActive, this.enquiryForDefault);

    request
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (response) => {
          const savedItem = response.data;
          const resetOthers = Boolean(savedItem?.isDefault);
          if (editingId === null) {
            this.enquiryForItems.update((items) => [
              ...(resetOthers ? items.map((i) => ({ ...i, isDefault: false })) : items),
              savedItem,
            ]);
          } else {
            this.enquiryForItems.update((items) =>
              items.map((item) =>
                item.id === editingId
                  ? savedItem
                  : resetOthers
                  ? { ...item, isDefault: false }
                  : item
              )
            );
          }
          this.isModalOpen.set(false);
          this.formSubmitted.set(false);
          this.editingItemId.set(null);

          const savedName = savedItem?.name || name;
          void this.alertService.success(
            editingId === null
              ? `${savedName} added successfully.`
              : `${savedName} updated successfully.`
          );
        },
        error: () =>
          this.saveError.set(
            `Unable to ${editingId === null ? 'add' : 'update'} this enquiry type. Please try again.`
          ),
      });
  }

  requestDelete(item: EnquiryFor): void {
    this.itemPendingDelete.set(item);
    this.deleteError.set(null);
  }

  cancelDelete(): void {
    if (this.saving()) {
      return;
    }
    this.itemPendingDelete.set(null);
    this.deleteError.set(null);
  }

  confirmDelete(): void {
    const item = this.itemPendingDelete();
    if (!item || this.saving()) {
      return;
    }

    this.deleteError.set(null);
    this.saving.set(true);
    this.enquiryForService
      .deleteEnquiryFor(item.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.enquiryForItems.update((items) =>
            items.filter((entry) => entry.id !== item.id)
          );
          this.itemPendingDelete.set(null);
          void this.alertService.success(`${item.name} deleted successfully.`);
        },
        error: () =>
          this.deleteError.set('Unable to delete this enquiry type. Please try again.'),
      });
  }
}
