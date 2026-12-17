import { CommonModule } from '@angular/common';
import gsap from 'gsap';
import { AppNavbarComponent } from '../../../../centralized/app-navbar.component';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  MENU_MODULES,
  ManagedUser,
  MenuPermissionsMap,
  PermissionAction,
  UserFormModel,
  UserRole,
  UserStatus,
  UserSummaryData,
  UserTypeOption,
} from '../../models/user-management.model';
import { AlertService } from '../../services/alert.service';
import { AuthService } from '../../services/auth.service';
import { UserManagementService } from '../../services/user-management.service';
import { DataTableComponent } from '../../shared/components/data-table/data-table.component';
import { PageInitionComponent } from '../../shared/components/page-inition/page-inition.component';
import { ActionButtonComponent } from '../../shared/components/action-button/action-button.component';
import { DebouncedSearchComponent } from '../../shared/components/debounced-search/debounced-search.component';
import {
  DropdownComponent,
  SingleDropdownOption,
} from '../../shared/components/dropdown/dropdown.component';
import { LoaderComponent } from '../../shared/components/loader/loader.component';
import { UserModalComponent } from './user modal/user-modal.component';
import { WorkingStatusModalComponent } from './working modal/working-status-modal.component';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [
    CommonModule,
    PageInitionComponent,
    FormsModule,
    ActionButtonComponent,
    LoaderComponent,
    AppNavbarComponent,
    DataTableComponent,
    DebouncedSearchComponent,
    DropdownComponent,
    UserModalComponent,
    WorkingStatusModalComponent,
  ],
  templateUrl: './user-management.component.html',
  styleUrl: './user-management.component.scss',
})
export class UserManagementComponent implements OnInit {
  private readonly alertService = inject(AlertService);
  private readonly authService = inject(AuthService);
  private readonly userManagementService = inject(UserManagementService);

  readonly companies = signal<string[]>([]);
  readonly departments = signal<string[]>([]);
  readonly branches = signal<string[]>([]);
  readonly userTypes = signal<UserTypeOption[]>([]);
  readonly menuModules = MENU_MODULES;
  readonly permissionActions: { key: PermissionAction; label: string }[] = [
    { key: 'view', label: 'VIEW' },
    { key: 'save', label: 'SAVE' },
    { key: 'edit', label: 'EDIT' },
    { key: 'delete', label: 'DELETE' },
  ];
  readonly roles: UserRole[] = ['Admin', 'Manager', 'Operator', 'Viewer'];
  readonly statuses: UserStatus[] = ['Active', 'Inactive'];

  readonly users = signal<ManagedUser[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly searchQuery = signal('');
  readonly selectedRole = signal<'All' | UserRole>('All');
  readonly selectedBranch = signal<string>('All');
  readonly selectedStatus = signal<'All' | UserStatus>('All');
  readonly selectedBranchFilter = signal<SingleDropdownOption[]>([]);
  readonly selectedStatusFilter = signal<SingleDropdownOption[]>([]);
  readonly sortField = signal<'fullName' | 'role' | 'status'>('fullName');
  readonly sortAsc = signal(true);

  readonly currentPage = signal(1);
  readonly pageSizeOptions = [5, 10, 20, 50];
  readonly pageSize = signal(10);

  // Add / Edit modal state
  readonly isModalOpen = signal(false);
  readonly editingUserId = signal<number | string | null>(null);
  readonly modalFormInitial = signal<UserFormModel>(this.createEmptyForm());

  // Menu Permission Matrix modal state
  readonly permissionModalUser = signal<ManagedUser | null>(null);
  readonly loadingPermissions = signal(false);
  readonly permissionSearchQuery = signal('');
  readonly editingMatrix = signal<MenuPermissionsMap>({});

  // Inline status toggle loading state
  readonly togglingUserId = signal<number | string | null>(null);

  // Delete confirmation modal state
  readonly userPendingDelete = signal<ManagedUser | null>(null);

  // Working status modal state
  readonly workStatusModalUser = signal<ManagedUser | null>(null);
  readonly savingWorkStatus = signal(false);

  readonly summary = signal<UserSummaryData>({
    totalUsers: 0,
    activeAccounts: 0,
    administrators: 0,
    pendingInvites: 0,
    roleCounts: {
      All: 0,
      Admin: 0,
      Manager: 0,
      Operator: 0,
      Viewer: 0,
    },
  });

  readonly totalUsersCount = computed(() => this.summary().totalUsers);
  readonly roleCounts = computed(() => this.summary().roleCounts);

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.loading.set(true);
    this.userManagementService
      .getUsers()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.users.set(res?.data ?? []);
        },
        error: () => {
          // Handled by ApiService
        },
      });

    this.loadUserSummary();
    this.loadLookups();
  }

  loadUserSummary(): void {
    this.userManagementService.getUserSummary().subscribe({
      next: (res) => {
        if (res?.data) {
          this.summary.set(res.data);
        }
      },
    });
  }

  loadLookups(): void {
    this.userManagementService.getLookups().subscribe({
      next: (res) => {
        this.companies.set(res?.data?.companies ?? []);
        this.branches.set(res?.data?.branches ?? []);
        this.departments.set(res?.data?.departments ?? []);
        this.userTypes.set(res?.data?.userTypes ?? []);
      },
    });
  }

  readonly availableTeamMembers = computed(() => {
    const editingId = this.editingUserId();
    return this.users().filter((u) => u.id !== editingId);
  });

  readonly filteredUsers = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const role = this.selectedRole();
    const branch = this.selectedBranch();
    const status = this.selectedStatus();
    const field = this.sortField();
    const asc = this.sortAsc();

    return this.users()
      .filter((user) => {
        if (role !== 'All' && user.role !== role) {
          return false;
        }
        if (branch !== 'All' && user.branch !== branch) {
          return false;
        }
        if (status !== 'All' && user.status !== status) {
          return false;
        }
        if (!query) {
          return true;
        }
        return (
          user.fullName.toLowerCase().includes(query) ||
          user.username.toLowerCase().includes(query) ||
          user.email.toLowerCase().includes(query) ||
          user.department.toLowerCase().includes(query) ||
          user.branch.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        const valA = a[field].toLowerCase();
        const valB = b[field].toLowerCase();
        if (valA < valB) return asc ? -1 : 1;
        if (valA > valB) return asc ? 1 : -1;
        return 0;
      });
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredUsers().length / this.pageSize()))
  );

  readonly pagedUsers = computed(() => {
    const size = this.pageSize();
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * size;
    return this.filteredUsers().slice(start, start + size);
  });

  readonly pageRangeLabel = computed(() => {
    const total = this.filteredUsers().length;
    if (total === 0) {
      return 'Showing 0 users';
    }
    const size = this.pageSize();
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * size + 1;
    const end = Math.min(page * size, total);
    return `Showing ${start}–${end} of ${total} users`;
  });

  /** Page numbers with ellipsis, e.g. [1, '...', 4, 5, 6, '...', 12] */
  readonly pageNumbers = computed<(number | '...')[]>(() => {
    const total = this.totalPages();
    const current = Math.min(this.currentPage(), total);
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages: (number | '...')[] = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    if (start > 2) {
      pages.push('...');
    }
    for (let p = start; p <= end; p++) {
      pages.push(p);
    }
    if (end < total - 1) {
      pages.push('...');
    }
    pages.push(total);
    return pages;
  });

  readonly filteredMenuModules = computed(() => {
    const q = this.permissionSearchQuery().trim().toLowerCase();
    if (!q) {
      return this.menuModules;
    }
    return this.menuModules.filter(
      (m) =>
        m.label.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
    );
  });

  readonly allMatrixGranted = computed(() => {
    const matrix = this.editingMatrix();
    return this.menuModules.every((mod) => {
      const entry = matrix[mod.key];
      return entry?.view && entry?.save && entry?.edit && entry?.delete;
    });
  });

  setRoleFilter(role: 'All' | UserRole): void {
    this.selectedRole.set(role);
    this.currentPage.set(1);
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1);
  }

  onBranchDropdownChange(items: SingleDropdownOption[]): void {
    this.selectedBranchFilter.set(items);
    this.selectedBranch.set(items[0]?.label || 'All');
    this.currentPage.set(1);
  }

  onStatusDropdownChange(items: SingleDropdownOption[]): void {
    this.selectedStatusFilter.set(items);
    this.selectedStatus.set((items[0]?.label as UserStatus) || 'All');
    this.currentPage.set(1);
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.selectedRole.set('All');
    this.selectedBranch.set('All');
    this.selectedStatus.set('All');
    this.selectedBranchFilter.set([]);
    this.selectedStatusFilter.set([]);
    this.currentPage.set(1);
  }

  toggleSort(field: 'fullName' | 'role' | 'status'): void {
    if (this.sortField() === field) {
      this.sortAsc.update((v) => !v);
    } else {
      this.sortField.set(field);
      this.sortAsc.set(true);
    }
  }

  // Add / Edit Modal
  openAddModal(): void {
    this.editingUserId.set(null);
    this.modalFormInitial.set(this.createEmptyForm());
    this.isModalOpen.set(true);
  }

  openEditModal(user: ManagedUser): void {
    this.editingUserId.set(user.id);
    const initialForm: UserFormModel = {
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      phone: !user.phone || user.phone === '—' ? '' : user.phone,
      password: user.password ?? '',
      confirmPassword: user.password ?? '',
      companyName: user.companyName || this.companies()[0] || '',
      userTypeId: user.userTypeId ?? this.userTypes()[0]?.id ?? null,
      userTypeName:
        user.userTypeName ||
        this.userTypes().find((t) => t.id === user.userTypeId)?.name ||
        this.userTypes()[0]?.name ||
        '',
      teamMembers: [...(user.teamMembers ?? [])],
      role: user.role,
      department: user.department === '—' ? '' : user.department,
      branch: user.branch === '—' ? '' : user.branch,
      status: user.status,
      workStatusId: user.workStatusId ?? null,
      workStatusName:
        user.workStatusName && user.workStatusName !== '—'
          ? user.workStatusName
          : '',
    };
    this.modalFormInitial.set(initialForm);
    this.isModalOpen.set(true);

    this.userManagementService.getUserById(user.id).subscribe({
      next: (res) => {
        const detail = res?.data;
        if (detail && this.editingUserId() === user.id) {
          this.modalFormInitial.set({
            ...initialForm,
            phone: !detail.phone || detail.phone === '—' ? '' : detail.phone,
            password: detail.password ?? '',
            confirmPassword: detail.password ?? '',
            companyName: detail.companyName || this.companies()[0] || '',
            userTypeId: detail.userTypeId ?? this.userTypes()[0]?.id ?? null,
            userTypeName:
              detail.userTypeName ||
              this.userTypes().find((t) => t.id === detail.userTypeId)?.name ||
              initialForm.userTypeName ||
              '',
            teamMembers: [...(detail.teamMembers ?? [])],
            workStatusId: detail.workStatusId ?? user.workStatusId ?? null,
            workStatusName:
              detail.workStatusName && detail.workStatusName !== '—'
                ? detail.workStatusName
                : initialForm.workStatusName,
          });
        }
      },
    });
  }

  closeModal(): void {
    if (this.saving()) {
      return;
    }
    this.isModalOpen.set(false);
    this.editingUserId.set(null);
  }

  saveUser(formModel: UserFormModel): void {
    if (this.saving()) {
      return;
    }

    const editId = this.editingUserId();
    const selectedType = this.userTypes().find(
      (t) => t.id === Number(formModel.userTypeId)
    );

    const payload = {
      fullName: formModel.fullName.trim(),
      username: formModel.username.trim(),
      email: formModel.email.trim(),
      phone: formModel.phone.trim(),
      password: formModel.password,
      confirmPassword: formModel.confirmPassword,
      companyName: formModel.companyName.trim(),
      userTypeId: selectedType ? selectedType.id : formModel.userTypeId,
      userTypeName: selectedType?.name || formModel.userTypeName || undefined,
      teamMembers: [...formModel.teamMembers],
      role: (formModel.role || 'Operator') as UserRole,
      department: formModel.department.trim(),
      branch: formModel.branch.trim(),
      status: formModel.status,
      workStatusId: formModel.workStatusId ?? null,
      companyCode: this.authService.companyCode(),
    };

    this.saving.set(true);

    if (editId !== null) {
      this.userManagementService
        .updateUser(editId, payload)
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: (res) => {
            if (res?.data) {
              this.users.update((list) =>
                list.map((u) => (u.id === editId ? res.data : u))
              );
            }
            this.loadUserSummary();
            this.loadLookups();
            this.isModalOpen.set(false);
            this.editingUserId.set(null);
            void this.alertService.success(
              res?.message || `Updated profile for ${payload.fullName}.`
            );
          },
          error: () => {
            // Handled by ApiService
          },
        });
      return;
    }

    this.userManagementService
      .createUser(payload)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          if (res?.data) {
            this.users.update((list) => [res.data, ...list]);
          }
          this.currentPage.set(1);
          this.loadUserSummary();
          this.loadLookups();
          this.isModalOpen.set(false);
          this.editingUserId.set(null);
          void this.alertService.success(
            res?.message || `Added ${payload.fullName} to Solaris workspace.`
          );
        },
        error: () => {
          // Handled by ApiService
        },
      });
  }

  // Menu Permission Matrix Modal
  openPermissionModal(user: ManagedUser): void {
    this.permissionSearchQuery.set('');
    this.editingMatrix.set({});
    this.permissionModalUser.set(user);
    this.loadingPermissions.set(true);

    this.userManagementService
      .getUserPermissions(user.id)
      .pipe(finalize(() => this.loadingPermissions.set(false)))
      .subscribe({
        next: (res) => {
          if (this.permissionModalUser()?.id === user.id) {
            this.editingMatrix.set(
              this.cloneMatrix(res?.data?.menuPermissions ?? {})
            );
          }
        },
        error: () => {
          if (this.permissionModalUser()?.id === user.id) {
            this.permissionModalUser.set(null);
          }
        },
      });
  }

  closePermissionModal(): void {
    if (this.saving()) {
      return;
    }
    this.permissionModalUser.set(null);
    this.loadingPermissions.set(false);
    this.permissionSearchQuery.set('');
    this.editingMatrix.set({});
  }

  isModuleRowAllChecked(moduleKey: string): boolean {
    const entry = this.editingMatrix()[moduleKey];
    return !!(entry?.view && entry?.save && entry?.edit && entry?.delete);
  }

  toggleModuleRowAll(moduleKey: string): void {
    const shouldCheck = !this.isModuleRowAllChecked(moduleKey);
    this.editingMatrix.update((current) => ({
      ...current,
      [moduleKey]: {
        view: shouldCheck,
        save: shouldCheck,
        edit: shouldCheck,
        delete: shouldCheck,
      },
    }));
  }

  hasMatrixPermission(moduleKey: string, action: PermissionAction): boolean {
    return !!this.editingMatrix()[moduleKey]?.[action];
  }

  toggleMatrixPermission(moduleKey: string, action: PermissionAction): void {
    this.editingMatrix.update((current) => {
      const prev = current[moduleKey] ?? {
        view: false,
        save: false,
        edit: false,
        delete: false,
      };
      return {
        ...current,
        [moduleKey]: {
          ...prev,
          [action]: !prev[action],
        },
      };
    });
  }

  isColumnAllChecked(action: PermissionAction): boolean {
    const visible = this.filteredMenuModules();
    if (visible.length === 0) {
      return false;
    }
    const matrix = this.editingMatrix();
    return visible.every((mod) => !!matrix[mod.key]?.[action]);
  }

  isColumnIndeterminate(action: PermissionAction): boolean {
    const visible = this.filteredMenuModules();
    const matrix = this.editingMatrix();
    const checkedCount = visible.filter((mod) => !!matrix[mod.key]?.[action]).length;
    return checkedCount > 0 && checkedCount < visible.length;
  }

  toggleColumnAll(action: PermissionAction): void {
    const visible = this.filteredMenuModules();
    const shouldCheck = !this.isColumnAllChecked(action);
    this.editingMatrix.update((current) => {
      const next: MenuPermissionsMap = { ...current };
      for (const mod of visible) {
        const prev = next[mod.key] ?? {
          view: false,
          save: false,
          edit: false,
          delete: false,
        };
        next[mod.key] = {
          ...prev,
          [action]: shouldCheck,
        };
      }
      return next;
    });
  }

  permissionAccessStats(): { granted: number; total: number; percent: number } {
    const matrix = this.editingMatrix();
    const total = this.menuModules.length * this.permissionActions.length;
    if (total === 0) return { granted: 0, total: 0, percent: 0 };
    let granted = 0;
    for (const mod of this.menuModules) {
      for (const action of this.permissionActions) {
        if (matrix[mod.key]?.[action.key]) {
          granted++;
        }
      }
    }
    return {
      granted,
      total,
      percent: Math.round((granted / total) * 100),
    };
  }

  applyPermissionPreset(preset: 'readonly' | 'editor' | 'full' | 'clear'): void {
    const next: MenuPermissionsMap = {};
    for (const mod of this.menuModules) {
      next[mod.key] = {
        view: preset !== 'clear',
        save: preset === 'editor' || preset === 'full',
        edit: preset === 'editor' || preset === 'full',
        delete: preset === 'full',
      };
    }
    this.editingMatrix.set(next);
  }

  grantOrRevokeAllPermissions(): void {
    const grant = !this.allMatrixGranted();
    const next: MenuPermissionsMap = {};
    for (const mod of this.menuModules) {
      next[mod.key] = {
        view: grant,
        save: grant,
        edit: grant,
        delete: grant,
      };
    }
    this.editingMatrix.set(next);
  }

  saveUserPermissions(): void {
    const target = this.permissionModalUser();
    if (!target || this.saving()) {
      return;
    }

    const updatedMatrix = this.cloneMatrix(this.editingMatrix());
    this.saving.set(true);

    this.userManagementService
      .updateUserPermissions(target.id, updatedMatrix)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          this.permissionModalUser.set(null);
          this.permissionSearchQuery.set('');
          this.editingMatrix.set({});
          void this.alertService.success(
            res?.message || `Menu permissions saved for ${target.fullName}.`
          );
        },
        error: () => {
          // Handled by ApiService
        },
      });
  }

  // Inline Status Toggle
  toggleUserStatus(user: ManagedUser): void {
    if (this.togglingUserId() === user.id) {
      return;
    }

    const nextStatus: UserStatus = user.status === 'Active' ? 'Inactive' : 'Active';
    this.togglingUserId.set(user.id);

    this.userManagementService
      .updateUserStatus(user.id, nextStatus)
      .pipe(finalize(() => this.togglingUserId.set(null)))
      .subscribe({
        next: (res) => {
          if (res?.data) {
            this.users.update((list) =>
              list.map((u) => (u.id === user.id ? res.data : u))
            );
          } else {
            this.users.update((list) =>
              list.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u))
            );
          }
          this.loadUserSummary();
          void this.alertService.success(
            res?.message || `${user.fullName} is now ${nextStatus}.`
          );
        },
        error: () => {
          // Handled by ApiService
        },
      });
  }

  // Working Status Modal
  openWorkStatusModal(user: ManagedUser): void {
    this.workStatusModalUser.set(user);
  }

  closeWorkStatusModal(): void {
    if (this.savingWorkStatus()) {
      return;
    }
    this.workStatusModalUser.set(null);
  }

  saveUserWorkStatus(workStatusId: number): void {
    const target = this.workStatusModalUser();
    if (!target || this.savingWorkStatus()) {
      return;
    }
    this.savingWorkStatus.set(true);
    this.userManagementService
      .updateUserWorkStatus(target.id, workStatusId)
      .pipe(finalize(() => this.savingWorkStatus.set(false)))
      .subscribe({
        next: (res) => {
          if (res?.data) {
            this.users.update((list) =>
              list.map((u) => (u.id === target.id ? res.data : u))
            );
          }
          this.workStatusModalUser.set(null);
          void this.alertService.success(
            res?.message || `Working status updated for ${target.fullName}.`
          );
        },
        error: () => {
          // Handled by ApiService
        },
      });
  }

  // Delete Confirmation Modal
  requestDelete(user: ManagedUser): void {
    this.userPendingDelete.set(user);
  }

  cancelDelete(): void {
    if (this.saving()) {
      return;
    }
    this.userPendingDelete.set(null);
  }

  confirmDelete(): void {
    const target = this.userPendingDelete();
    if (!target || this.saving()) {
      return;
    }

    this.saving.set(true);
    this.userManagementService
      .deleteUser(target.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          this.users.update((list) => list.filter((u) => u.id !== target.id));
          this.loadUserSummary();
          this.userPendingDelete.set(null);
          void this.alertService.success(
            res?.message || `${target.fullName} was removed from the directory.`
          );
        },
        error: () => {
          // Handled by ApiService
        },
      });
  }

  readonly avatarPickerUser = signal<ManagedUser | null>(null);
  readonly avatarPresets = [
    'male-1', 'female-1', 'Felix', 'Aneka', 'Zoe', 'Leo', 'Maya', 'Kai',
  ];

  openAvatarPicker(user: ManagedUser, event: Event): void {
    event.stopPropagation();
    this.avatarPickerUser.set(user);
  }

  closeAvatarPicker(): void {
    this.avatarPickerUser.set(null);
  }

  selectAvatarSeed(user: ManagedUser, seed: string, event?: Event): void {
    const targetAvatar = document.querySelector(`.avatar[data-user-id="${user.id}"]`) as HTMLElement | null;
    const sourceEl = (event?.currentTarget as HTMLElement | null)?.querySelector('img') as HTMLImageElement | null;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReduced && sourceEl && targetAvatar) {
      const from = sourceEl.getBoundingClientRect();
      const to = targetAvatar.getBoundingClientRect();

      const walker = document.createElement('img');
      walker.src = sourceEl.src;
      walker.style.position = 'fixed';
      walker.style.left = `${from.left}px`;
      walker.style.top = `${from.top}px`;
      walker.style.width = `${from.width}px`;
      walker.style.height = `${from.height}px`;
      walker.style.borderRadius = '50%';
      walker.style.objectFit = 'cover';
      walker.style.zIndex = '9999';
      walker.style.pointerEvents = 'none';
      walker.style.boxShadow = '0 10px 24px rgba(100, 140, 220, 0.45)';
      document.body.appendChild(walker);

      const dx = to.left - from.left;
      const dy = to.top - from.top;

      const tl = gsap.timeline({
        onComplete: () => {
          walker.remove();
          localStorage.setItem(`um_avatar_seed_${user.id}`, seed);
          gsap.fromTo(targetAvatar, { scale: 0.78 }, { scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.5)' });
        },
      });

      tl.to(walker, {
        x: dx,
        y: dy,
        width: to.width,
        height: to.height,
        duration: 0.65,
        ease: 'power2.inOut',
      }, 0).to(walker, {
        keyframes: [
          { yPercent: -18, rotation: -8, duration: 0.14 },
          { yPercent: 0, rotation: 8, duration: 0.14 },
          { yPercent: -14, rotation: -6, duration: 0.14 },
          { yPercent: 0, rotation: 0, duration: 0.14 },
        ],
        ease: 'sine.inOut',
      }, 0);

      this.avatarPickerUser.set(null);
      return;
    }

    localStorage.setItem(`um_avatar_seed_${user.id}`, seed);
    this.avatarPickerUser.set(null);
  }

  getAvatarUrl(name: string, userId?: number | string): string {
    const saved = userId ? localStorage.getItem(`um_avatar_seed_${userId}`) : null;
    const key = (saved || name || '').trim();
    if (key === 'male-1' || key === 'female-1') {
      return `assets/avatars/${key}.jpg`;
    }
    if (!saved && userId !== undefined) {
      return Number(userId) % 2 === 0 ? 'assets/avatars/female-1.jpg' : 'assets/avatars/male-1.jpg';
    }
    const seed = encodeURIComponent(key || 'User');
    return `https://api.dicebear.com/9.x/avataaars/svg?seed=${seed}&backgroundColor=transparent`;
  }

  getAvatarColor(name: string): string {
    const colors = [
      'linear-gradient(135deg, #DDE9FF 0%, #B8D2FF 100%)',
      'linear-gradient(135deg, #D8F3EC 0%, #A7E8D8 100%)',
      'linear-gradient(135deg, #FFE4EC 0%, #FFC2D4 100%)',
      'linear-gradient(135deg, #E2E0FF 0%, #C5C0FF 100%)',
      'linear-gradient(135deg, #FFF0D6 0%, #FFDFA8 100%)',
      'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 100%)',
    ];
    let hash = 0;
    const str = (name || 'U').trim();
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }

  getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(Number(size) || 10);
    this.currentPage.set(1);
  }

  private cloneMatrix(matrix: MenuPermissionsMap): MenuPermissionsMap {
    const copy: MenuPermissionsMap = {};
    for (const mod of this.menuModules) {
      const entry = matrix[mod.key];
      copy[mod.key] = {
        view: !!entry?.view,
        save: !!entry?.save,
        edit: !!entry?.edit,
        delete: !!entry?.delete,
      };
    }
    return copy;
  }

  private createEmptyForm(): UserFormModel {
    return {
      fullName: '',
      username: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      companyName: '',
      userTypeId: null,
      userTypeName: '',
      teamMembers: [],
      role: '',
      department: '',
      branch: '',
      status: 'Active',
      workStatusId: null,
      workStatusName: '',
    };
  }
}
