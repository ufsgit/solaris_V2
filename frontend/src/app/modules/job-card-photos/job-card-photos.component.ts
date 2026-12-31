import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import {
  JobCardPhoto,
  SaveJobCardPhotoPayload,
} from '../../models/job-card-photo.model';
import { AlertService } from '../../services/alert.service';
import { JobCardPhotoService } from '../../services/job-card-photo.service';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import {
  DataTableComponent,
  TableColumn,
} from '../../shared/components/data-table/data-table.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { JobCardPhotoModalComponent } from './job-card-photo-modal/job-card-photo-modal.component';

@Component({
  selector: 'app-job-card-photos',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    DataTableComponent,
    DebouncedSearchComponent,
    DropdownComponent,
    ActionButtonComponent,
    ConfirmModalComponent,
    JobCardPhotoModalComponent,
  ],
  templateUrl: './job-card-photos.component.html',
  styleUrl: './job-card-photos.component.scss',
})
export class JobCardPhotosComponent implements OnInit {
  private readonly photoService = inject(JobCardPhotoService);
  private readonly alertService = inject(AlertService);

  readonly activeOptions: SingleDropdownOption[] = [
    { id: 0, label: 'All Status' },
    { id: 1, label: 'Active' },
    { id: 2, label: 'Inactive' },
  ];

  readonly photos = signal<JobCardPhoto[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly search = signal('');
  readonly activeFilter = signal('all');
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);

  readonly modalOpen = signal(false);
  readonly editingPhoto = signal<JobCardPhoto | null>(null);
  readonly deletingPhoto = signal<JobCardPhoto | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'rowNo', label: '#' },
    { key: 'jobCardDisplay', label: 'Job Card' },
    { key: 'photoUrlDisplay', label: 'Photo URL' },
    { key: 'uploadedAtDisplay', label: 'Uploaded At' },
    { key: 'activeLabel', label: 'Status', type: 'badge' },
  ];

  readonly tableRows = computed<Record<string, unknown>[]>(() => {
    const start = (this.page() - 1) * this.limit();
    return this.photos().map((p, idx) => ({
      ...p,
      rowNo: start + idx + 1,
      jobCardDisplay: p.jobCardNo || `JC #${p.jobCardId}`,
      photoUrlDisplay:
        p.photoUrl && p.photoUrl.length > 60
          ? p.photoUrl.slice(0, 60) + '…'
          : p.photoUrl || '—',
      uploadedAtDisplay: p.uploadedAtDisplay || '—',
      activeLabel: p.isActive ? 'Active' : 'Inactive',
      activeLabelVariant: p.isActive ? 'success' : 'neutral',
    }));
  });

  get selectedActiveItems(): SingleDropdownOption[] {
    const current = this.activeFilter();
    if (current === 'active') return [this.activeOptions[1]];
    if (current === 'inactive') return [this.activeOptions[2]];
    return [this.activeOptions[0]];
  }

  ngOnInit(): void {
    this.loadPhotos();
  }

  loadPhotos(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.photoService
      .getJobCardPhotos({
        search: this.search(),
        active: this.activeFilter(),
        page: this.page(),
        limit: this.limit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          const list = res?.data || [];
          this.photos.set(list);
          this.total.set(res?.pagination?.total ?? list.length);
          this.totalPages.set(res?.pagination?.totalPages ?? 1);
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.message || 'Failed to load job card photos.');
        },
      });
  }

  onSearchChange(term: string): void {
    this.search.set(term);
    this.page.set(1);
    this.loadPhotos();
  }

  onActiveDropdownChange(items: SingleDropdownOption[]): void {
    const selectedId = Number(items?.[0]?.id ?? 0);
    this.activeFilter.set(
      selectedId === 1 ? 'active' : selectedId === 2 ? 'inactive' : 'all'
    );
    this.page.set(1);
    this.loadPhotos();
  }

  goToPage(nextPage: number): void {
    this.page.set(nextPage);
    this.loadPhotos();
  }

  openAddModal(): void {
    this.editingPhoto.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(row: Record<string, unknown>): void {
    const item = this.photos().find((p) => p.id === Number(row['id'])) || null;
    this.editingPhoto.set(item);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingPhoto.set(null);
  }

  savePhoto(payload: SaveJobCardPhotoPayload): void {
    if (this.saving()) return;
    this.saving.set(true);
    const current = this.editingPhoto();
    const req$ = current
      ? this.photoService.updateJobCardPhoto(current.id, payload)
      : this.photoService.createJobCardPhoto(payload);

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.closeModal();
        this.alertService.success(
          current
            ? 'Job card photo updated successfully.'
            : 'Job card photo added successfully.'
        );
        this.loadPhotos();
      },
      error: (err) => {
        this.alertService.error(err?.error?.message || 'Failed to save job card photo.');
      },
    });
  }

  confirmDelete(row: Record<string, unknown>): void {
    const item = this.photos().find((p) => p.id === Number(row['id'])) || null;
    this.deletingPhoto.set(item);
  }

  cancelDelete(): void {
    this.deletingPhoto.set(null);
  }

  executeDelete(): void {
    const target = this.deletingPhoto();
    if (!target) return;
    this.saving.set(true);
    this.photoService
      .deleteJobCardPhoto(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.deletingPhoto.set(null);
          this.alertService.success('Job card photo deleted successfully.');
          this.loadPhotos();
        },
        error: (err) => {
          this.alertService.error(err?.error?.message || 'Failed to delete job card photo.');
        },
      });
  }
}
