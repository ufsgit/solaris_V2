import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  DocumentSequence,
  SaveDocumentSequencePayload,
} from '../../models/document-sequence.model';
import { AlertService } from '../../services/alert.service';
import { DocumentSequenceService } from '../../services/document-sequence.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { DocumentSequenceModalComponent } from './document-sequence-modal/document-sequence-modal.component';

@Component({
  selector: 'app-document-sequences',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    ActionButtonComponent,
    ConfirmModalComponent,
    DataTableComponent,
    DebouncedSearchComponent,
    DropdownComponent,
    DocumentSequenceModalComponent,
  ],
  templateUrl: './document-sequences.component.html',
  styleUrl: './document-sequences.component.scss',
})
export class DocumentSequencesComponent implements OnInit {
  private readonly documentSequenceService = inject(DocumentSequenceService);
  private readonly alertService = inject(AlertService);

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

  readonly documentSequences = signal<DocumentSequence[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingSequence = signal<DocumentSequence | null>(null);
  readonly deletingSequence = signal<DocumentSequence | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'companyName', label: 'Company Name' },
    { key: 'docType', label: 'Doc Type' },
    { key: 'prefixDisplay', label: 'Prefix' },
    { key: 'nextNumber', label: 'Next Number' },
    { key: 'fyCode', label: 'FY Code' },
    { key: 'statusLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.documentSequences().map((ds, idx) => ({
      ...ds,
      rowNo: start + idx + 1,
      prefixDisplay: ds.prefix || '—',
      statusLabel: ds.isActive ? 'Active' : 'Inactive',
      statusLabelVariant: ds.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedStatusItems(): SingleDropdownOption[] {
    const current = this.statusFilter();
    const id = current === 'active' ? 1 : current === 'inactive' ? 2 : 0;
    return this.statusOptions.filter((o) => o.id === id);
  }

  ngOnInit(): void {
    this.loadDocumentSequences();
  }

  loadDocumentSequences(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.documentSequenceService
      .getDocumentSequences({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.documentSequences.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load document sequences.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadDocumentSequences();
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    const id = items[0]?.id ?? 0;
    this.statusFilter.set(this.statusIdMap[id] ?? 'all');
    this.page.set(1);
    this.loadDocumentSequences();
  }

  goToPage(p: number): void {
    this.page.set(Math.min(this.totalPages(), Math.max(1, p)));
    this.loadDocumentSequences();
  }

  openAddModal(): void {
    this.editingSequence.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: DocumentSequence): void {
    this.editingSequence.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editingSequence.set(null);
  }

  saveDocumentSequence(payload: SaveDocumentSequencePayload): void {
    const editing = this.editingSequence();
    this.saving.set(true);
    this.errorMessage.set(null);

    const request$ = editing
      ? this.documentSequenceService.updateDocumentSequence(editing.id, payload)
      : this.documentSequenceService.createDocumentSequence(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.editingSequence.set(null);
        void this.alertService.success(
          editing ? 'Document sequence updated.' : 'Document sequence created.'
        );
        this.loadDocumentSequences();
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to save document sequence.';
        this.errorMessage.set(msg);
      },
    });
  }

  confirmDelete(row: DocumentSequence): void {
    this.deletingSequence.set(row);
  }

  cancelDelete(): void {
    if (this.saving()) return;
    this.deletingSequence.set(null);
  }

  executeDelete(): void {
    const target = this.deletingSequence();
    if (!target) return;
    this.saving.set(true);

    this.documentSequenceService
      .deleteDocumentSequence(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingSequence.set(null);
          void this.alertService.success('Document sequence deleted.');
          this.loadDocumentSequences();
        },
        error: () => {
          this.deletingSequence.set(null);
          this.errorMessage.set('Failed to delete document sequence.');
        },
      });
  }
}
