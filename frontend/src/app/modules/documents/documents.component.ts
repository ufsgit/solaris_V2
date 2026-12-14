import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  DocumentTypeItem,
  DocumentsApiResponse,
  DocumentsService,
} from '../../services/documents.service';
import { DocumentCategoryService } from '../../services/document-category.service';
import {
  DataTableComponent,
  TableColumn,
} from '../../shared/components/data-table/data-table.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';

@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    DropdownComponent,
    DataTableComponent,
  ],
  templateUrl: './documents.component.html',
  styleUrl: './documents.component.scss',
})
export class DocumentsComponent implements OnInit {
  private readonly documentsService = inject(DocumentsService);
  private readonly categoryService = inject(DocumentCategoryService);

  readonly columns: TableColumn[] = [
    { key: 'id', label: '#' },
    { key: 'name', label: 'Document Type' },
    { key: 'categoryName', label: 'Document Category' },
  ];

  readonly items = signal<DocumentTypeItem[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly searchQuery = signal('');
  readonly page = signal(1);
  readonly limit = 10;

  readonly isModalOpen = signal(false);
  readonly editingItem = signal<DocumentTypeItem | null>(null);
  readonly itemPendingDelete = signal<DocumentTypeItem | null>(null);
  formName = '';
  categoryOptions: SingleDropdownOption[] = [];
  selectedCategoryItems: SingleDropdownOption[] = [];
  formMandatory = false;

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
    this.loadDocuments();
    this.categoryService.getCategories().subscribe({
      next: (res) => {
        this.categoryOptions = (res?.data ?? []).map((c) => ({
          id: c.id,
          label: c.name,
        }));
      },
    });
  }

  loadDocuments(): void {
    this.loading.set(true);
    this.documentsService
      .getDocumentTypes()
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
    this.selectedCategoryItems = [];
    this.formMandatory = false;
    this.isModalOpen.set(true);
  }

  openEditModal(item: DocumentTypeItem): void {
    this.editingItem.set(item);
    this.formName = item.name;
    this.selectedCategoryItems = item.categoryId
      ? [{ id: item.categoryId, label: item.categoryName || '' }]
      : [];
    this.formMandatory = false;
    this.isModalOpen.set(true);
  }

  onCategorySelect(items: SingleDropdownOption[]): void {
    this.selectedCategoryItems = items;
  }

  closeModal(): void {
    if (this.saving()) return;
    this.isModalOpen.set(false);
  }

  saveDocumentType(): void {
    const name = this.formName.trim();
    if (!name || this.saving()) return;
    this.saving.set(true);
    const payload = {
      name,
      categoryId: this.selectedCategoryItems[0]?.id ?? null,
      categoryName: this.selectedCategoryItems[0]?.label ?? '',
      isMandatory: this.formMandatory,
    };
    const editing = this.editingItem();
    const req$: Observable<DocumentsApiResponse<unknown>> = editing
      ? this.documentsService.updateDocumentType(editing.id, payload)
      : this.documentsService.createDocumentType(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.isModalOpen.set(false);
        this.loadDocuments();
      },
    });
  }

  confirmDelete(item: DocumentTypeItem): void {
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
    this.documentsService
      .deleteDocumentType(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.itemPendingDelete.set(null);
          this.items.update((list) => list.filter((i) => i.id !== target.id));
        },
      });
  }
}
