import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import { CustomFieldSection, SaveSectionPayload } from '../../../models/custom-fields.model';
import { CustomFieldsService } from '../../../services/custom-fields.service';
import { SectionModalComponent } from './section-modal/section-modal.component';
import { DebouncedSearchComponent } from '../../../shared/components/debounced-search/debounced-search.component';
import { DropdownComponent, SingleDropdownOption } from '../../../shared/components/dropdown/dropdown.component';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal/confirm-modal.component';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';

@Component({
  selector: 'app-custom-fields',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    SectionModalComponent,
    DebouncedSearchComponent,
    DropdownComponent,
    ConfirmModalComponent,
    DataTableComponent,
    ActionButtonComponent,
  ],
  templateUrl: './custom-fields.component.html',
  styleUrl: './custom-fields.component.scss',
})
export class CustomFieldsComponent implements OnInit {
  private readonly customFieldsService = inject(CustomFieldsService);
  private readonly router = inject(Router);

  readonly sections = signal<CustomFieldSection[]>([]);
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

  readonly columns: TableColumn[] = [
    { key: 'sectionName', label: 'Section Name' },
    { key: 'sortOrder', label: 'Sort Order' },
    { key: 'statusLabel', label: 'Status' },
  ];

  readonly tableRows = computed(() =>
    this.sections().map((s) => ({
      ...s,
      statusLabel: s.isActive ? 'Active' : 'Inactive',
    }))
  );

  readonly modalOpen = signal(false);
  readonly editingSection = signal<CustomFieldSection | null>(null);
  readonly deletingSection = signal<CustomFieldSection | null>(null);

  ngOnInit(): void {
    this.loadSections();
  }

  loadSections(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.customFieldsService
      .getSections({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.sections.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load custom field sections.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadSections();
  }

  onStatusChange(value: 'all' | 'active' | 'inactive'): void {
    this.statusFilter.set(value);
    this.page.set(1);
    this.loadSections();
  }

  goToPage(nextPage: number): void {
    if (nextPage < 1 || nextPage > this.totalPages()) return;
    this.page.set(nextPage);
    this.loadSections();
  }

  openAddModal(): void {
    this.editingSection.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(section: CustomFieldSection): void {
    this.editingSection.set(section);
    this.modalOpen.set(true);
  }

  manageFields(section: CustomFieldSection): void {
    sessionStorage.setItem(
      'selectedCustomFieldSection',
      JSON.stringify({ sectionId: section.sectionId, sectionName: section.sectionName })
    );
    void this.router.navigate(['/custom-fields'], {
      state: { sectionId: section.sectionId, sectionName: section.sectionName },
    });
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingSection.set(null);
  }

  saveSection(payload: SaveSectionPayload): void {
    this.saving.set(true);
    const current = this.editingSection();
    const req$ = current
      ? this.customFieldsService.updateSection(current.sectionId, payload)
      : this.customFieldsService.createSection(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.closeModal();
        this.loadSections();
      },
      error: () => this.errorMessage.set('Failed to save section.'),
    });
  }

  deleteSection(section: CustomFieldSection): void {
    this.deletingSection.set(section);
  }

  cancelDelete(): void {
    this.deletingSection.set(null);
  }

  confirmDelete(): void {
    const section = this.deletingSection();
    if (!section) return;

    this.saving.set(true);
    this.customFieldsService
      .deleteSection(section.sectionId)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingSection.set(null);
          this.loadSections();
        },
        error: () => this.errorMessage.set('Failed to delete section.'),
      });
  }
}
