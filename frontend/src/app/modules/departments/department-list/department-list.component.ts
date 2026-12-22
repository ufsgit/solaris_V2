import { CommonModule } from '@angular/common';
import { AppNavbarComponent } from '../../../../../centralized/app-navbar.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { ActionButtonComponent } from '../../../shared/components/action-button/action-button.component';
import { DebouncedSearchComponent } from '../../../shared/components/debounced-search/debounced-search.component';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import {
  BranchOption,
  DepartmentItem,
  SaveDepartmentPayload,
} from '../../../models/department.model';
import { AlertService } from '../../../services/alert.service';
import { DepartmentService } from '../../../services/department.service';
import { AddDepartmentModalComponent } from '../add-department-modal/add-department-modal.component';

@Component({
  selector: 'app-department-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppNavbarComponent,
    AddDepartmentModalComponent,
    ActionButtonComponent,
    DataTableComponent,
    DebouncedSearchComponent,
  ],
  templateUrl: './department-list.component.html',
  styleUrl: './department-list.component.scss',
})
export class DepartmentListComponent implements OnInit {
  private readonly departmentService = inject(DepartmentService);
  private readonly alertService = inject(AlertService);
  private readonly router = inject(Router);

  readonly departments = signal<DepartmentItem[]>([]);
  readonly branches = signal<BranchOption[]>([]);
  readonly searchQuery = signal('');
  readonly loading = signal(false);
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly total = signal(0);
  readonly totalPages = signal(1);
  readonly saving = signal(false);

  readonly isModalOpen = signal(false);
  readonly editingDepartment = signal<DepartmentItem | null>(null);
  readonly departmentPendingDelete = signal<DepartmentItem | null>(null);

  readonly filteredDepartments = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const list = this.departments();
    if (!query) return list;
    return list.filter(
      (d) =>
        d.departmentName.toLowerCase().includes(query) ||
        d.branchName.toLowerCase().includes(query) ||
        d.description.toLowerCase().includes(query)
    );
  });

  ngOnInit(): void {
    this.loadBranches();
    this.loadDepartments();
  }

  loadBranches(): void {
    this.departmentService.getBranches().subscribe({
      next: (res) => {
        if (res.success) {
          this.branches.set(res.data || []);
        }
      },
    });
  }

  loadDepartments(): void {
    this.loading.set(true);
    this.departmentService
      .getDepartmentsPaginated(this.searchQuery(), this.page(), this.limit())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          if (res.success) {
            this.departments.set(res.data || []);
            if (res.pagination) {
              this.page.set(res.pagination.page);
              this.total.set(res.pagination.total);
              this.totalPages.set(res.pagination.totalPages);
            }
          }
        },
        error: () => {
          this.alertService.error('Error', 'Failed to load departments.');
        },
      });
  }

  onPageChange(nextPage: number): void {
    if (nextPage === this.page() || nextPage < 1 || nextPage > this.totalPages()) return;
    this.page.set(nextPage);
    this.loadDepartments();
  }

  getInitials(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'DP';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  getAvatarTone(name: string): number {
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) {
      hash = (hash * 31 + name.charCodeAt(i)) | 0;
    }
    return Math.abs(hash) % 6;
  }

  openAddModal(): void {
    this.editingDepartment.set(null);
    this.isModalOpen.set(true);
  }

  openEditModal(dept: DepartmentItem): void {
    this.editingDepartment.set(dept);
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.isModalOpen.set(false);
    this.editingDepartment.set(null);
  }

  handleModalSave(payload: SaveDepartmentPayload): void {
    const editing = this.editingDepartment();
    this.saving.set(true);

    const request$ = editing
      ? this.departmentService.updateDepartment(editing.departmentId, payload)
      : this.departmentService.createDepartment(payload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (res) => {
        if (res.success) {
          this.isModalOpen.set(false);
          this.editingDepartment.set(null);
          this.alertService.success(
            editing ? 'Department Updated' : 'Department Added',
            res.message || 'Department saved successfully.'
          );
          this.loadDepartments();
        }
      },
      error: (err) => {
        this.alertService.error(
          'Save Failed',
          err?.error?.message || 'Unable to save department.'
        );
      },
    });
  }

  openChooseCustomFields(dept: DepartmentItem): void {
    this.router.navigate(['/departments', dept.departmentId, 'custom-fields']);
  }

  confirmDelete(dept: DepartmentItem): void {
    this.departmentPendingDelete.set(dept);
  }

  cancelDelete(): void {
    this.departmentPendingDelete.set(null);
  }

  deleteConfirmed(): void {
    const target = this.departmentPendingDelete();
    if (!target) return;

    this.saving.set(true);
    this.departmentService
      .deleteDepartment(target.departmentId)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          if (res.success) {
            this.departmentPendingDelete.set(null);
            this.departments.update((list) =>
              list.filter((d) => d.departmentId !== target.departmentId)
            );
            this.alertService.success('Deleted', 'Department removed successfully.');
          }
        },
        error: () => {
          this.alertService.error('Error', 'Failed to delete department.');
        },
      });
  }
}
