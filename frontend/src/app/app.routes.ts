import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'company-code', pathMatch: 'full' },
  {
    path: 'company-code',
    loadComponent: () =>
      import('./modules/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./modules/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./modules/dashboard/dashboard.component').then(
        (m) => m.DashboardComponent
      ),
  },
  {
    path: 'user-management',
    loadComponent: () =>
      import('./modules/user-management/user-management.component').then(
        (m) => m.UserManagementComponent
      ),
  },
  {
    path: 'enquiry-for',
    loadComponent: () =>
      import('./modules/enquiry-for/enquiry-for.component').then(
        (m) => m.EnquiryForComponent
      ),
  },
  {
    path: 'integration',
    loadComponent: () =>
      import('./modules/integration/integration.component').then(
        (m) => m.IntegrationComponent
      ),
  },
  { path: 'users', redirectTo: 'user-management', pathMatch: 'full' },
  {
    path: 'leads',
    loadComponent: () =>
      import('./modules/leads/lead-list/lead-list.component').then((m) => m.LeadListComponent),
  },
  {
    path: 'leads/add',
    loadComponent: () =>
      import('./modules/leads/add-lead/add-lead.component').then((m) => m.AddLeadComponent),
  },
  {
    path: 'leads/edit/:id',
    loadComponent: () =>
      import('./modules/leads/add-lead/add-lead.component').then((m) => m.AddLeadComponent),
  },
  {
    path: 'leads/:id',
    loadComponent: () =>
      import('./modules/leads/lead-detail/lead-detail.component').then((m) => m.LeadDetailComponent),
  },
  {
    path: 'companies',
    loadComponent: () =>
      import('./modules/companies/company-management.component').then(
        (m) => m.CompanyManagementComponent
      ),
  },
  {
    path: 'branches',
    loadComponent: () =>
      import('./modules/branches/branch-management.component').then(
        (m) => m.BranchManagementComponent
      ),
  },
  { path: 'branch', redirectTo: 'branches', pathMatch: 'full' },
  {
    path: 'status',
    loadComponent: () =>
      import('./modules/status/status.component').then((m) => m.StatusComponent),
  },
  {
    path: 'departments',
    loadComponent: () =>
      import('./modules/departments/department-list/department-list.component').then(
        (m) => m.DepartmentListComponent
      ),
  },
  {
    path: 'departments/:id/custom-fields',
    loadComponent: () =>
      import('./modules/departments/department-custom-fields/department-custom-fields.component').then(
        (m) => m.DepartmentCustomFieldsComponent
      ),
  },
  {
    path: 'custom-field-sections',
    loadComponent: () =>
      import('./modules/custom-fields/custom-fields-section/custom-fields.component').then(
        (m) => m.CustomFieldsComponent
      ),
  },
  {
    path: 'custom-fields',
    loadComponent: () =>
      import('./modules/custom-fields/custom-fields/custom-fields.component').then(
        (m) => m.CustomFieldsPageComponent
      ),
  },
  { path: '**', redirectTo: 'company-code' },
];
