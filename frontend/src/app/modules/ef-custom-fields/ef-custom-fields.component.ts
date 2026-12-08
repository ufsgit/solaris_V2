import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { ApiService } from '../../services/api.service';
import { AlertService } from '../../services/alert.service';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownOption,
  DropdownSelectComponent,
} from '../../shared/components/dropdown-select/dropdown-select.component';
import { EfMappingModalComponent } from './modal/ef-mapping-modal.component';

interface EfMappingRow {
  efCustomFieldId: number;
  efId: number;
  efName: string;
  fieldId: number;
  fieldName: string;
  sectionId: number;
  sectionName: string;
  [key: string]: unknown;
}

@Component({
  selector: 'app-ef-custom-fields',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    DropdownSelectComponent,
    DataTableComponent,
    DebouncedSearchComponent,
    ConfirmModalComponent,
    EfMappingModalComponent,
  ],
  template: `
    <div class="efcf-page">
      <app-navbar activeId="ef-custom-fields" />
      <main class="efcf-shell">
        <header class="efcf-header">
          <h1>Enquiry Custom Fields Mapping</h1>
          <button type="button" class="btn-primary" (click)="openAddModal()">
            + Assign Field
          </button>
        </header>

        @if (errorMessage()) {
          <div class="efcf-alert">{{ errorMessage() }}</div>
        }

        <section class="efcf-card">
          <app-data-table
            [columns]="columns"
            [rows]="mappings()"
            [loading]="loading()"
            emptyText="No mappings found."
          >
            <div table-toolbar class="efcf-form">
              <div class="efcf-field">
                <app-dropdown-select
                  type="enquiry_for"
                  [multiSelect]="false"
                  placeholder="Filter by Enquiry For..."
                  [selectedItems]="filterEf"
                  (selectionChange)="onFilterEf($event)"
                />
              </div>
              <app-debounced-search
                placeholder="Search section name..."
                [debounceMs]="300"
                [value]="sectionSearch()"
                (searchChange)="onSectionSearch($event)"
              />
              @if (filterEf.length > 0) {
                <button type="button" (click)="onFilterEf([])">Clear Filter</button>
              }
            </div>

            <ng-template #actions let-row>
              <button type="button" (click)="deletingRow.set(row)">Delete</button>
            </ng-template>
          </app-data-table>
        </section>
      </main>

      <app-ef-mapping-modal
        [open]="modalOpen()"
        [saving]="saving()"
        [allFields]="allFields()"
        [mapping]="editingRow()"
        (close)="closeModal()"
        (save)="saveMapping($event)"
      />

      <app-confirm-modal
        [open]="!!deletingRow()"
        [loading]="saving()"
        title="Delete Mapping"
        [message]="'Are you sure you want to remove ' + (deletingRow()?.fieldName || '') + ' from ' + (deletingRow()?.efName || '') + '?'"
        confirmLabel="Delete"
        (cancel)="deletingRow.set(null)"
        (confirm)="confirmRemove()"
      />
    </div>
  `,
  styles: [
    `
      .efcf-page {
        min-height: 100vh;
        background: var(--bg-canvas, #f4f6fb);
        color: var(--text-primary, #0f172a);
      }
      .efcf-shell {
        width: 100%;
        padding: 16px 16px 32px;
      }
      .efcf-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 16px;
      }
      .efcf-header h1 {
        margin: 0;
        font-size: 1.5rem;
        font-weight: 700;
      }
      .efcf-alert {
        margin-bottom: 12px;
        padding: 10px 14px;
        border-radius: 10px;
        background: #fee2e2;
        color: #991b1b;
      }
      .efcf-card {
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 16px;
      }
      .efcf-form {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
        margin-bottom: 14px;
      }
      .efcf-field {
        min-width: 260px;
      }
      button {
        padding: 7px 12px;
        border-radius: 8px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        background: var(--surface-card, #ffffff);
        color: inherit;
        cursor: pointer;
      }
      .btn-primary {
        background: var(--accent, #2563eb);
        border-color: var(--accent, #2563eb);
        color: #ffffff;
        height: 40px;
        padding: 0 16px;
      }
    `,
  ],
})
export class EfCustomFieldsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly alert = inject(AlertService);

  readonly allFields = signal<any[]>([]);
  readonly mappings = signal<EfMappingRow[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly modalOpen = signal(false);
  readonly editingRow = signal<EfMappingRow | null>(null);
  readonly deletingRow = signal<EfMappingRow | null>(null);
  readonly sectionSearch = signal('');

  readonly filteredMappings = computed(() => {
    const q = this.sectionSearch().trim().toLowerCase();
    const list = this.mappings();
    return q ? list.filter((m) => m.sectionName.toLowerCase().includes(q)) : list;
  });

  readonly columns: TableColumn[] = [
    { key: 'efName', label: 'Enquiry For' },
    { key: 'sectionName', label: 'Section' },
    { key: 'fieldName', label: 'Field' },
  ];

  filterEf: DropdownOption[] = [];

  ngOnInit(): void {
    this.loadAllFields();
    this.loadMappings();
  }

  onFilterEf(items: DropdownOption[]): void {
    this.filterEf = items;
    this.loadMappings();
  }

  loadAllFields(): void {
    this.api
      .get<{ success: boolean; data: any[] }>('/web/custom-fields/fields?page=1&limit=100')
      .subscribe({
        next: (res) => this.allFields.set(res?.data ?? []),
      });
  }

  onSectionSearch(value: string): void {
    this.sectionSearch.set(value);
    this.loadMappings();
  }

  loadMappings(): void {
    const query = new URLSearchParams();
    const efId = this.filterEf[0]?.id;
    if (efId) query.set('efId', String(efId));
    if (this.sectionSearch().trim()) query.set('sectionSearch', this.sectionSearch().trim());
    const qs = query.toString() ? `?${query.toString()}` : '';
    this.loading.set(true);
    this.api
      .get<{ success: boolean; data: EfMappingRow[] }>(`/web/custom-fields/ef-mappings${qs}`)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => this.mappings.set(res?.data ?? []),
        error: () => this.errorMessage.set('Failed to load mappings.'),
      });
  }

  openAddModal(): void {
    this.editingRow.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: EfMappingRow): void {
    this.editingRow.set(row);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingRow.set(null);
  }

  saveMapping(payload: { efId: number; efName: string; fieldId: number }): void {
    this.saving.set(true);
    const current = this.editingRow();
    const req$ = current
      ? this.api.delete(`/web/custom-fields/ef-mappings/${current.efCustomFieldId}`)
      : null;

    const doCreate = () =>
      this.api
        .post<{ success: boolean }>('/web/custom-fields/ef-mappings', payload)
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: () => {
            this.alert.success('Success', current ? 'Mapping updated.' : 'Field assigned.');
            this.closeModal();
            this.loadMappings();
          },
          error: (err) =>
            this.alert.error('Error', err?.error?.message || 'Failed to save mapping.'),
        });

    if (req$) {
      req$.subscribe({
        next: () => doCreate(),
        error: () => {
          this.saving.set(false);
          this.errorMessage.set('Failed to update mapping.');
        },
      });
    } else {
      doCreate();
    }
  }

  confirmRemove(): void {
    const row = this.deletingRow();
    if (!row) return;

    this.saving.set(true);
    this.api
      .delete(`/web/custom-fields/ef-mappings/${row.efCustomFieldId}`)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.alert.success('Deleted', 'Mapping removed.');
          this.deletingRow.set(null);
          this.loadMappings();
        },
        error: () => this.alert.error('Error', 'Failed to remove mapping.'),
      });
  }
}
