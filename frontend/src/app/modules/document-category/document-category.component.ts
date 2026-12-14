import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  DocumentCategoryApiResponse,
  DocumentCategoryItem,
  DocumentCategoryService,
} from '../../services/document-category.service';
import {
  DataTableComponent,
  TableColumn,
} from '../../shared/components/data-table/data-table.component';

@Component({
  selector: 'app-document-category',
  standalone: true,
  imports: [CommonModule, FormsModule, AppNavbarComponent, DataTableComponent],
  templateUrl: './document-category.component.html',
  styleUrl: './document-category.component.scss',
})
export class DocumentCategoryComponent implements OnInit {
  private readonly categoryService = inject(DocumentCategoryService);

  readonly columns: TableColumn[] = [
    { key: 'id', label: '#' },
    { key: 'name', label: 'Document Category' },
  ];

  readonly items = signal<DocumentCategoryItem[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly searchQuery = signal('');
  readonly page = signal(1);
  readonly limit = 10;

  readonly isModalOpen = signal(false);
  readonly editingItem = signal<DocumentCategoryItem | null>(null);
  readonly itemPendingDelete = signal<DocumentCategoryItem | null>(null);
  formName = '';

  readonly filteredItems = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return this.items();
    return this.items().filter((item) => item.name.toLowerCase().includes(q));
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredItems().length / this.limit))
  );

  readonly pagedItems = computed(() => {
    const start = (this.page() - 1) * this.limit;
    return this.filteredItems().slice(start, start + this.limit);
  });

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.loading.set(true);
    this.categoryService
      .getCategories()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.items.set(res?.data ?? []);
        },
      });
  }

  openAddModal(): void {
    this.editingItem.set(null);
    this.formName = '';
    this.isModalOpen.set(true);
  }

  openEditModal(item: DocumentCategoryItem): void {
    this.editingItem.set(item);
    this.formName = item.name;
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.isModalOpen.set(false);
  }

  saveCategory(): void {
    const name = this.formName.trim();
    if (!name || this.saving()) return;
    this.saving.set(true);
    const editing = this.editingItem();
    const req$: Observable<DocumentCategoryApiResponse<unknown>> = editing
      ? this.categoryService.updateCategory(editing.id, name)
      : this.categoryService.createCategory(name);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.isModalOpen.set(false);
        this.loadCategories();
      },
    });
  }

  confirmDelete(item: DocumentCategoryItem): void {
    this.itemPendingDelete.set(item);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.itemPendingDelete.set(null);
  }

  deleteConfirmed(): void {
    const target = this.itemPendingDelete();
    if (!target || this.saving()) return;
    this.saving.set(true);
    this.categoryService
      .deleteCategory(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.itemPendingDelete.set(null);
          this.items.update((list) => list.filter((i) => i.id !== target.id));
        },
      });
  }
}
