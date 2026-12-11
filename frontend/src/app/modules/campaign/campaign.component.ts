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
  ],
  templateUrl: './campaign.component.html',
  styleUrl: './campaign.component.scss',
})
export class CampaignComponent implements OnInit {
  private readonly campaignService = inject(CampaignService);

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
    { key: 'enquiryForDisplay', label: 'Enquiry For' },
    { key: 'companyDisplay', label: 'Company' },
    { key: 'branchDisplay', label: 'Branch' },
    { key: 'departmentDisplay', label: 'Department' },
    { key: 'assignedUserDisplay', label: 'Assigned User' },
    { key: 'statusLabel', label: 'Status' },
  ];

  readonly tableRows = computed(() =>
    this.campaigns().map((c) => ({
      ...c,
      enquiryForDisplay: c.enquiryForName || '-',
      companyDisplay: c.companyName || '-',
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
