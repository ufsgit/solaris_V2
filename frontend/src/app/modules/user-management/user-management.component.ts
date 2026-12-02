import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  MENU_MODULES,
  ManagedUser,
  MenuPermissionsMap,
  PermissionAction,
  UserRole,
  UserStatus,
  UserSummaryData,
} from '../../models/user-management.model';
import { AlertService } from '../../services/alert.service';
import { AuthService } from '../../services/auth.service';
import { UserManagementService } from '../../services/user-management.service';
import { LoaderComponent } from '../../shared/components/loader/loader.component';

interface UserFormModel {
  fullName: string;
  username: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  role: UserRole;
  department: string;
  branch: string;
  status: UserStatus;
}

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, FormsModule, LoaderComponent],
  templateUrl: './user-management.component.html',
  styleUrl: './user-management.component.scss',
})
export class UserManagementComponent implements OnInit {
  private readonly alertService = inject(AlertService);
  private readonly authService = inject(AuthService);
  private readonly userManagementService = inject(UserManagementService);

  readonly departments = signal<string[]>([]);
  readonly branches = signal<string[]>([]);
  readonly menuModules = MENU_MODULES;
  readonly permissionActions: { key: PermissionAction; label: string }[] = [
    { key: 'view', label: 'VIEW' },
    { key: 'save', label: 'SAVE' },
    { key: 'edit', label: 'EDIT' },
    { key: 'delete', label: 'DELETE' },
  ];
  readonly roles: UserRole[] = ['Admin', 'Manager', 'Operator', 'Viewer'];
  readonly statuses: UserStatus[] = ['Active', 'Pending', 'Inactive'];

  readonly users = signal<ManagedUser[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly searchQuery = signal('');
  readonly selectedRole = signal<'All' | UserRole>('All');
  readonly selectedBranch = signal<string>('All');
  readonly selectedStatus = signal<'All' | UserStatus>('All');
  readonly sortField = signal<'fullName' | 'role' | 'status'>('fullName');
  readonly sortAsc = signal(true);

  readonly currentPage = signal(1);
  readonly pageSizeOptions = [5, 10, 20, 50];
  readonly pageSize = signal(10);

  // Add / Edit modal state
  readonly isModalOpen = signal(false);
  readonly editingUserId = signal<number | string | null>(null);
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  formModel: UserFormModel = this.createEmptyForm();

  // Menu Permission Matrix modal state
  readonly permissionModalUser = signal<ManagedUser | null>(null);
  readonly loadingPermissions = signal(false);
  readonly permissionSearchQuery = signal('');
  readonly editingMatrix = signal<MenuPermissionsMap>({});

  // Status Activation / Deactivation popup state
  readonly statusModalUser = signal<ManagedUser | null>(null);

  // Delete confirmation modal state
  readonly userPendingDelete = signal<ManagedUser | null>(null);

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
        this.branches.set(res?.data?.branches ?? []);
        this.departments.set(res?.data?.departments ?? []);
      },
    });
  }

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

  onBranchChange(value: string): void {
    this.selectedBranch.set(value);
    this.currentPage.set(1);
  }

  onStatusChange(value: 'All' | UserStatus): void {
    this.selectedStatus.set(value);
    this.currentPage.set(1);
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.selectedRole.set('All');
    this.selectedBranch.set('All');
    this.selectedStatus.set('All');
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
    this.showPassword.set(false);
    this.showConfirmPassword.set(false);
    this.formModel = this.createEmptyForm();
    this.isModalOpen.set(true);
  }

  openEditModal(user: ManagedUser): void {
    this.editingUserId.set(user.id);
    this.showPassword.set(false);
    this.showConfirmPassword.set(false);
    this.formModel = {
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      phone: !user.phone || user.phone === '—' ? '' : user.phone,
      password: '',
      confirmPassword: '',
      role: user.role,
      department: user.department === '—' ? '' : user.department,
      branch: user.branch === '—' ? '' : user.branch,
      status: user.status,
    };
    this.isModalOpen.set(true);

    this.userManagementService.getUserById(user.id).subscribe({
      next: (res) => {
        const detail = res?.data;
        if (detail && this.editingUserId() === user.id) {
          this.formModel.phone =
            !detail.phone || detail.phone === '—' ? '' : detail.phone;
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
    this.showPassword.set(false);
    this.showConfirmPassword.set(false);
  }

  toggleShowPassword(): void {
    this.showPassword.update((v) => !v);
  }

  toggleShowConfirmPassword(): void {
    this.showConfirmPassword.update((v) => !v);
  }

  saveUser(): void {
    if (this.saving()) {
      return;
    }

    const fullName = this.formModel.fullName.trim();
    const username = this.formModel.username.trim();
    const email = this.formModel.email.trim();
    const password = this.formModel.password;
    const confirmPassword = this.formModel.confirmPassword;

    if (!fullName || !username || !email) {
      void this.alertService.error('Full name, username, and email are required.');
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      void this.alertService.error('Please enter a valid email address.');
      return;
    }

    const editId = this.editingUserId();
    if (editId === null && (!password || !confirmPassword)) {
      void this.alertService.error('Please enter and confirm the password.');
      return;
    }

    if ((password || confirmPassword) && password !== confirmPassword) {
      void this.alertService.error('Password and Confirm Password do not match.');
      return;
    }

    const payload = {
      fullName,
      username,
      email,
      phone: this.formModel.phone.trim(),
      password: password || undefined,
      role: this.formModel.role,
      department: this.formModel.department.trim(),
      branch: this.formModel.branch.trim(),
      status: this.formModel.status,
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
              res?.message || `Updated profile for ${fullName}.`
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
            res?.message || `Added ${fullName} to Solaris workspace.`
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

  // Status Activation Popup
  openStatusModal(user: ManagedUser): void {
    this.statusModalUser.set(user);
  }

  closeStatusModal(): void {
    if (this.saving()) {
      return;
    }
    this.statusModalUser.set(null);
  }

  confirmStatusChange(): void {
    const target = this.statusModalUser();
    if (!target || this.saving()) {
      return;
    }

    const nextStatus: UserStatus = target.status === 'Active' ? 'Inactive' : 'Active';
    this.saving.set(true);

    this.userManagementService
      .updateUserStatus(target.id, nextStatus)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          if (res?.data) {
            this.users.update((list) =>
              list.map((u) => (u.id === target.id ? res.data : u))
            );
          }
          this.loadUserSummary();
          this.statusModalUser.set(null);
          void this.alertService.success(
            res?.message || `${target.fullName} is now ${nextStatus}.`,
            nextStatus === 'Active' ? 'User Activated' : 'User Deactivated'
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
      role: 'Operator',
      department: this.departments()[0] ?? '',
      branch: this.branches()[0] ?? '',
      status: 'Active',
    };
  }
}
