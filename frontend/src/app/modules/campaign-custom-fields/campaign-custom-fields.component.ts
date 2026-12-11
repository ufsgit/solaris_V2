import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { Campaign } from '../../models/campaign.model';
import { AlertService } from '../../services/alert.service';
import { ApiService } from '../../services/api.service';
import { CampaignService } from '../../services/campaign.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { CampaignMappingModalComponent } from './modal/campaign-mapping-modal.component';

interface CampaignMappingRow {
  campaignCustomFieldId: number;
  campaignId: number;
  campaignName: string;
  fieldId: number;
  fieldName: string;
  sectionId: number | null;
  sectionName: string;
  [key: string]: unknown;
}

@Component({
  selector: 'app-campaign-custom-fields',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ActionButtonComponent,
    AppNavbarComponent,
    DataTableComponent,
    DebouncedSearchComponent,
    ConfirmModalComponent,
    DropdownComponent,
    CampaignMappingModalComponent,
  ],
  template: `
    <div class="ccf-page">
      <app-navbar activeId="campaign-custom-fields" />
      <main class="ccf-shell">
        <header class="ccf-header">
          <h1>Campaign Custom Fields Mapping</h1>
          <app-action-button
            variant="primary"
            label="+ Assign Field"
            [fullWidth]="false"
            (pressed)="openAddModal()"
          ></app-action-button>
        </header>

        @if (errorMessage()) {
          <div class="ccf-alert">{{ errorMessage() }}</div>
        }

        <section class="ccf-card">
          <app-data-table
            [columns]="columns"
            [rows]="mappings()"
            [loading]="loading()"
            emptyText="No mappings found."
          >
            <div table-toolbar class="ccf-form">
              <div class="ccf-field">
                <app-dropdown
                  [staticOptions]="campaignFilterOptions"
                  placeholder="Filter by Campaign..."
                  [selectedItems]="selectedCampaignFilterItems"
                  (selectionChange)="onCampaignFilterDropdownChange($event)"
                />
              </div>
              <app-debounced-search
                placeholder="Search section name..."
                [debounceMs]="300"
                [value]="sectionSearch()"
                (searchChange)="onSectionSearch($event)"
              />
              @if (filterCampaignId()) {
                <app-action-button
                  variant="secondary"
                  size="sm"
                  label="Clear Filter"
                  [fullWidth]="false"
                  (pressed)="onFilterCampaign(null)"
                ></app-action-button>
              }
            </div>

            <ng-template #actions let-row>
              <app-action-button
                variant="danger"
                size="sm"
                label="Delete"
                [fullWidth]="false"
                (pressed)="deletingRow.set(row)"
              ></app-action-button>
            </ng-template>
          </app-data-table>
        </section>
      </main>

      <app-campaign-mapping-modal
        [open]="modalOpen()"
        [saving]="saving()"
        [allCampaigns]="allCampaigns()"
        [allFields]="allFields()"
        (close)="closeModal()"
        (save)="saveMapping($event)"
      />

      <app-confirm-modal
        [open]="!!deletingRow()"
        [loading]="saving()"
        title="Delete Mapping"
        [message]="'Are you sure you want to remove ' + (deletingRow()?.fieldName || '') + ' from ' + (deletingRow()?.campaignName || '') + '?'"
        confirmLabel="Delete"
        (cancel)="deletingRow.set(null)"
        (confirm)="confirmRemove()"
      />
    </div>
  `,
  styles: [
    `
      .ccf-page {
        min-height: 100vh;
        background: var(--bg-canvas, #f4f6fb);
        color: var(--text-primary, #0f172a);
      }
      .ccf-shell {
        width: 100%;
        padding: 16px 16px 32px;
      }
      .ccf-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 16px;
      }
      .ccf-header h1 {
        margin: 0;
        font-size: 1.5rem;
        font-weight: 700;
      }
      .ccf-alert {
        margin-bottom: 12px;
        padding: 10px 14px;
        border-radius: 10px;
        background: #fee2e2;
        color: #991b1b;
      }
      .ccf-card {
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 16px;
      }
      .ccf-form {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
        margin-bottom: 14px;
      }
      .ccf-field {
        min-width: 240px;
      }
      .ccf-field select {
        width: 100%;
        padding: 8px 11px;
        border: 1px solid var(--border-subtle, #dbe2ea);
        border-radius: 9px;
        background: var(--surface-card, #ffffff);
        color: inherit;
        font-size: 0.88rem;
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
export class CampaignCustomFieldsComponent implements OnInit {
  get campaignFilterOptions(): SingleDropdownOption[] {
    return this.allCampaigns().map((c) => ({ id: c.campaignId, label: c.campaignName }));
  }

  get selectedCampaignFilterItems(): SingleDropdownOption[] {
    const id = this.filterCampaignId();
    return id ? this.campaignFilterOptions.filter((o) => o.id === id) : [];
  }

  onCampaignFilterDropdownChange(items: SingleDropdownOption[]): void {
    this.onFilterCampaign(items.length ? Number(items[0].id) : null);
  }
  private readonly api = inject(ApiService);
  private readonly campaignService = inject(CampaignService);
  private readonly alert = inject(AlertService);

  readonly allCampaigns = signal<Campaign[]>([]);
  readonly allFields = signal<any[]>([]);
  readonly mappings = signal<CampaignMappingRow[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly modalOpen = signal(false);
  readonly deletingRow = signal<CampaignMappingRow | null>(null);
  readonly filterCampaignId = signal<number | null>(null);
  readonly sectionSearch = signal('');

  readonly columns: TableColumn[] = [
    { key: 'campaignName', label: 'Campaign' },
    { key: 'sectionName', label: 'Section' },
    { key: 'fieldName', label: 'Field' },
  ];

  ngOnInit(): void {
    this.loadAllCampaigns();
    this.loadAllFields();
    this.loadMappings();
  }

  loadAllCampaigns(): void {
    this.campaignService.getCampaigns({ status: 'active', page: 1, limit: 100 }).subscribe({
      next: (res) => this.allCampaigns.set(res?.data ?? []),
    });
  }

  loadAllFields(): void {
    this.api
      .get<{ success: boolean; data: any[] }>('/web/custom-fields/fields?page=1&limit=100')
      .subscribe({
        next: (res) => this.allFields.set(res?.data ?? []),
      });
  }

  onFilterCampaign(campaignId: number | null): void {
    this.filterCampaignId.set(campaignId);
    this.loadMappings();
  }

  onSectionSearch(value: string): void {
    this.sectionSearch.set(value);
    this.loadMappings();
  }

  loadMappings(): void {
    const query = new URLSearchParams();
    const cid = this.filterCampaignId();
    if (cid) query.set('campaignId', String(cid));
    if (this.sectionSearch().trim()) query.set('sectionSearch', this.sectionSearch().trim());
    const qs = query.toString() ? `?${query.toString()}` : '';

    this.loading.set(true);
    this.errorMessage.set(null);
    this.api
      .get<{ success: boolean; data: CampaignMappingRow[] }>(`/web/campaign-custom-fields${qs}`)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => this.mappings.set(res?.data ?? []),
        error: () => this.errorMessage.set('Failed to load mappings.'),
      });
  }

  openAddModal(): void {
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
  }

  saveMapping(payload: { campaignId: number; campaignName: string; fieldId: number }): void {
    this.saving.set(true);
    this.api
      .post<{ success: boolean }>('/web/campaign-custom-fields', payload)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.alert.success('Success', 'Field assigned.');
          this.closeModal();
          this.loadMappings();
        },
        error: (err) =>
          this.alert.error('Error', err?.error?.message || 'Failed to save mapping.'),
      });
  }

  confirmRemove(): void {
    const row = this.deletingRow();
    if (!row) return;

    this.saving.set(true);
    this.api
      .delete(`/web/campaign-custom-fields/${row.campaignCustomFieldId}`)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.alert.success('Success', 'Mapping removed.');
          this.deletingRow.set(null);
          this.loadMappings();
        },
        error: () => this.alert.error('Error', 'Failed to delete mapping.'),
      });
  }
}
