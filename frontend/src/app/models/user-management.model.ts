export type UserRole = 'Admin' | 'Manager' | 'Operator' | 'Viewer';
export type UserStatus = 'Active' | 'Inactive';
export type PermissionAction = 'view' | 'save' | 'edit' | 'delete';

export interface MenuPermissionEntry {
  view: boolean;
  save: boolean;
  edit: boolean;
  delete: boolean;
}

export type MenuPermissionsMap = Record<string, MenuPermissionEntry>;

export interface MenuModuleDefinition {
  key: string;
  label: string;
  category: string;
}

export interface UserTypeOption {
  id: number;
  name: string;
}

export interface ManagedUser {
  id: number | string;
  fullName: string;
  username: string;
  email: string;
  phone?: string;
  password?: string;
  companyName?: string;
  userTypeId?: number;
  userTypeName?: string;
  teamMembers?: number[];
  role: UserRole;
  department: string;
  branch: string;
  status: UserStatus;
  workStatusId?: number | null;
  workStatusName?: string;
  workStatusColor?: string;
  lastActive: string;
  joinedDate?: string;
  menuPermissions?: MenuPermissionsMap;
}

export interface UserSummaryData {
  totalUsers: number;
  activeAccounts: number;
  administrators: number;
  pendingInvites: number;
  roleCounts: Record<'All' | UserRole, number>;
}

export interface UserFormModel {
  fullName: string;
  username: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  companyName: string;
  userTypeId: number | null;
  userTypeName?: string;
  teamMembers: number[];
  role: UserRole | '';
  department: string;
  branch: string;
  status: UserStatus;
  workStatusId?: number | null;
  workStatusName?: string;
}

export const MENU_MODULES: MenuModuleDefinition[] = [
  { key: 'dashboard', label: 'Dashboard Overview', category: 'Workspace' },
  { key: 'users', label: 'User Management', category: 'Administration' },
  { key: 'branches', label: 'Company & Branches', category: 'Administration' },
  { key: 'customers', label: 'Customer Directory', category: 'Operations' },
  { key: 'billing', label: 'Billing & Invoices', category: 'Finance' },
  { key: 'reports', label: 'Reports & Analytics', category: 'Insights' },
  { key: 'audit', label: 'Audit Logs', category: 'Security' },
  { key: 'settings', label: 'System Settings', category: 'Configuration' },
];

export function buildPermissionsForRole(role: UserRole): MenuPermissionsMap {
  const map: MenuPermissionsMap = {};
  for (const mod of MENU_MODULES) {
    if (role === 'Admin') {
      map[mod.key] = { view: true, save: true, edit: true, delete: true };
    } else if (role === 'Manager') {
      const canManage = mod.key !== 'settings' && mod.key !== 'audit';
      map[mod.key] = {
        view: true,
        save: canManage,
        edit: canManage,
        delete: mod.key === 'customers' || mod.key === 'billing',
      };
    } else if (role === 'Operator') {
      const isOperational =
        mod.key === 'dashboard' ||
        mod.key === 'customers' ||
        mod.key === 'billing' ||
        mod.key === 'reports';
      map[mod.key] = {
        view: isOperational,
        save: mod.key === 'customers' || mod.key === 'billing',
        edit: mod.key === 'customers',
        delete: false,
      };
    } else {
      map[mod.key] = {
        view: mod.key === 'dashboard' || mod.key === 'reports',
        save: false,
        edit: false,
        delete: false,
      };
    }
  }
  return map;
}
