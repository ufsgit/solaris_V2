import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import { CustomField, SaveFieldPayload } from '../../../models/custom-fields.model';
import { CustomFieldsService } from '../../../services/custom-fields.service';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal/confirm-modal.component';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../../shared/components/debounced-search/debounced-search.component';
import { DropdownComponent, SingleDropdownOption } from '../../../shared/components/dropdown/dropdown.component';
import { FieldModalComponent } from './field-modal/field-modal.component';

@Component({
  selector: 'app-custom-fields-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    DataTableComponent,
    DebouncedSearchComponent,
    DropdownComponent,
    FieldModalComponent,
    ConfirmModalComponent,
    ActionButtonComponent,
  ],
  templateUrl: './custom-fields.component.html',
  styleUrl: './custom-fields.component.scss',
})
export class CustomFieldsPageComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly customFieldsService = inject(CustomFieldsService);

  readonly sectionId = signal<number>(0);
  readonly sectionName = signal<string>('');
  readonly fields = signal<CustomField[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  readonly statusOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Status' },
    { id: 1, label: 'Active' },
    { id: 2, label: 'Inactive' },
  ];
  readonly selectedStatusItems = computed<SingleDropdownOption[]>(() => {
    const id = this.statusFilter() === 'active' ? 1 : this.statusFilter() === 'inactive' ? 2 : 0;
    return [this.statusOptions[id]];
  });
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingField = signal<CustomField | null>(null);
  readonly deletingField = signal<CustomField | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'fieldLabel', label: 'Label' },
    { key: 'fieldName', label: 'Key' },
    { key: 'fieldType', label: 'Type' },
    { key: 'sortOrder', label: 'Order' },
    { key: 'statusLabel', label: 'Status' },
  ];

  readonly tableRows = computed(() =>
    this.fields().map((f) => ({
      ...f,
      statusLabel: f.isActive ? 'Active' : 'Inactive',
    }))
  );

  ngOnInit(): void {
    const state = history.state as { sectionId?: number; sectionName?: string } | null;
    let id = Number(state?.sectionId) || 0;
    let name = state?.sectionName || '';

    if (!id) {
      try {
        const saved = JSON.parse(sessionStorage.getItem('selectedCustomFieldSection') || '{}');
        id = Number(saved.sectionId) || 0;
        name = saved.sectionName || '';
      } catch {
        // ignore parse error
      }
    }

    this.sectionId.set(id);
    this.sectionName.set(name);
    if (id) {
      this.loadFields();
    }
  }

  loadFields(): void {
    const id = this.sectionId();
    if (!id) return;

    this.loading.set(true);
    this.errorMessage.set(null);
    this.customFieldsService
      .getFields({
        sectionId: id,
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.fields.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load custom fields.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadFields();
  }

  onStatusChange(value: 'all' | 'active' | 'inactive'): void {
    this.statusFilter.set(value);
    this.page.set(1);
    this.loadFields();
  }

  goToPage(nextPage: number): void {
    if (nextPage < 1 || nextPage > this.totalPages()) return;
    this.page.set(nextPage);
    this.loadFields();
  }

  openAddModal(): void {
    this.editingField.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(field: CustomField): void {
    this.customFieldsService.getFieldById(field.fieldId).subscribe({
      next: (res) => {
        this.editingField.set(res.data ?? field);
        this.modalOpen.set(true);
      },
      error: () => {
        this.editingField.set(field);
        this.modalOpen.set(true);
      },
    });
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingField.set(null);
  }

  saveField(payload: SaveFieldPayload): void {
    this.saving.set(true);
    const current = this.editingField();
    const req$ = current
      ? this.customFieldsService.updateField(current.fieldId, payload)
      : this.customFieldsService.createField(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.closeModal();
        this.loadFields();
      },
      error: () => this.errorMessage.set('Failed to save custom field.'),
    });
  }

  deleteField(field: CustomField): void {
    this.deletingField.set(field);
  }

  cancelDelete(): void {
    this.deletingField.set(null);
  }

  confirmDelete(): void {
    const field = this.deletingField();
    if (!field) return;

    this.saving.set(true);
    this.customFieldsService
      .deleteField(field.fieldId)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingField.set(null);
          this.loadFields();
        },
        error: () => this.errorMessage.set('Failed to delete custom field.'),
      });
  }

  goBack(): void {
    void this.router.navigate(['/custom-field-sections']);
  }
}
