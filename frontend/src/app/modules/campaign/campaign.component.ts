import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { Campaign, SaveCampaignPayload } from '../../models/campaign.model';
import { CampaignService } from '../../services/campaign.service';
import { CampaignModalComponent } from './campaign-modal/campaign-modal.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table/data-table.component';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';

@Component({
  selector: 'app-campaign',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    CampaignModalComponent,
    DebouncedSearchComponent,
    ConfirmModalComponent,
    DataTableComponent,
    DropdownComponent,
    ActionButtonComponent,
  ],
  templateUrl: './campaign.component.html',
  styleUrl: './campaign.component.scss',
})
export class CampaignComponent implements OnInit {
  private readonly campaignService = inject(CampaignService);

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

  readonly campaigns = signal<Campaign[]>([]);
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
    { key: 'campaignName', label: 'Campaign Name' },
    { key: 'sourceDisplay', label: 'Source' },
    { key: 'branchDisplay', label: 'Branch' },
    { key: 'departmentDisplay', label: 'Department' },
    { key: 'assignedUserDisplay', label: 'Assigned User' },
    { key: 'statusLabel', label: 'Status' },
  ];

  readonly tableRows = computed(() =>
    this.campaigns().map((c) => ({
      ...c,
      sourceDisplay: c.sourceName || '-',
      branchDisplay: c.branchName || '-',
      departmentDisplay: c.departmentName || '-',
      assignedUserDisplay: c.userId && c.userName ? c.userName : 'Round Robin (Auto)',
      statusLabel: c.isActive ? 'Active' : 'Inactive',
    }))
  );

  readonly modalOpen = signal(false);
  readonly editingCampaign = signal<Campaign | null>(null);
  readonly deletingCampaign = signal<Campaign | null>(null);

  ngOnInit(): void {
    this.loadCampaigns();
  }

  loadCampaigns(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.campaignService
      .getCampaigns({
        search: this.search(),
        status: this.statusFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.campaigns.set(res?.data ?? []);
          this.total.set(res?.pagination?.total ?? 0);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: () => this.errorMessage.set('Failed to load campaigns.'),
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadCampaigns();
  }

  onStatusChange(value: 'all' | 'active' | 'inactive'): void {
    this.statusFilter.set(value);
    this.page.set(1);
    this.loadCampaigns();
  }

  goToPage(nextPage: number): void {
    if (nextPage < 1 || nextPage > this.totalPages()) return;
    this.page.set(nextPage);
    this.loadCampaigns();
  }

  openAddModal(): void {
    this.editingCampaign.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(campaign: Campaign): void {
    this.editingCampaign.set(campaign);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingCampaign.set(null);
  }

  saveCampaign(payload: SaveCampaignPayload): void {
    this.saving.set(true);
    this.errorMessage.set(null);
    const current = this.editingCampaign();
    const req$ = current
      ? this.campaignService.updateCampaign(current.campaignId, payload)
      : this.campaignService.createCampaign(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.closeModal();
        this.loadCampaigns();
      },
      error: (err) =>
        this.errorMessage.set(err?.error?.message || 'Failed to save campaign.'),
    });
  }

  deleteCampaign(campaign: Campaign): void {
    this.deletingCampaign.set(campaign);
  }

  cancelDelete(): void {
    this.deletingCampaign.set(null);
  }

  confirmDelete(): void {
    const campaign = this.deletingCampaign();
    if (!campaign) return;

    this.saving.set(true);
    this.campaignService
      .deleteCampaign(campaign.campaignId)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingCampaign.set(null);
          this.loadCampaigns();
        },
        error: () => this.errorMessage.set('Failed to delete campaign.'),
      });
  }
}
