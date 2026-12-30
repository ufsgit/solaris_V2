import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AuthService } from './services/auth.service';

/**
 * Agents (non-admin authenticated users) only have access to the Chat Inbox.
 * Unauthenticated preview access remains open while configuring /chatbot.
 */
const chatbotAdminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  if (!authService.isAuthenticated()) {
    return true;
  }
  const role = (authService.currentUser()?.role || '').toLowerCase();
  if (role === 'admin' || role === 'superadmin') {
    return true;
  }
  return router.createUrlTree(['/chatbot/inbox']);
};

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
    path: 'task-type',
    loadComponent: () =>
      import('./modules/task-type/task-type.component').then(
        (m) => m.TaskTypeComponent
      ),
  },
  {
    path: 'task-type/add',
    loadComponent: () =>
      import('./modules/task-type/add-task-type/add-task-type.component').then(
        (m) => m.AddTaskTypeComponent
      ),
  },
  {
    path: 'task-type/edit/:id',
    loadComponent: () =>
      import('./modules/task-type/add-task-type/add-task-type.component').then(
        (m) => m.AddTaskTypeComponent
      ),
  },
  {
    path: 'source',
    loadComponent: () =>
      import('./modules/source/source.component').then(
        (m) => m.SourceComponent
      ),
  },
  {
    path: 'purchase-orders',
    loadComponent: () =>
      import('./modules/purchase-orders/purchase-orders.component').then(
        (m) => m.PurchaseOrdersComponent
      ),
  },
  {
    path: 'purchase-invoices',
    loadComponent: () =>
      import('./modules/purchase-invoices/purchase-invoices.component').then(
        (m) => m.PurchaseInvoicesComponent
      ),
  },
  {
    path: 'purchase-returns',
    loadComponent: () =>
      import('./modules/purchase-returns/purchase-returns.component').then(
        (m) => m.PurchaseReturnsComponent
      ),
  },
  {
    path: 'company-setting',
    loadComponent: () =>
      import('./modules/company-setting/company-setting.component').then(
        (m) => m.CompanySettingComponent
      ),
  },
  {
    path: 'lead-import-export-logs',
    loadComponent: () =>
      import('./modules/lead-import-export-logs/lead-import-export-logs.component').then(
        (m) => m.LeadImportExportLogsComponent
      ),
  },
  {
    path: 'warehouses',
    loadComponent: () =>
      import('./modules/warehouses/warehouses.component').then(
        (m) => m.WarehousesComponent
      ),
  },
  {
    path: 'warehouse-stock',
    loadComponent: () =>
      import('./modules/warehouse-stock/warehouse-stock.component').then(
        (m) => m.WarehouseStockComponent
      ),
  },
  {
    path: 'suppliers',
    loadComponent: () =>
      import('./modules/suppliers/suppliers.component').then(
        (m) => m.SuppliersComponent
      ),
  },
  {
    path: 'customers',
    loadComponent: () =>
      import('./modules/customers/customers.component').then(
        (m) => m.CustomersComponent
      ),
  },
  {
    path: 'stock-transfers',
    loadComponent: () =>
      import('./modules/stock-transfers/stock-transfers.component').then(
        (m) => m.StockTransfersComponent
      ),
  },
  {
    path: 'bom-headers',
    loadComponent: () =>
      import('./modules/bom-headers/bom-headers.component').then(
        (m) => m.BomHeadersComponent
      ),
  },
  {
    path: 'bom-items',
    loadComponent: () =>
      import('./modules/bom-items/bom-items.component').then(
        (m) => m.BomItemsComponent
      ),
  },
  {
    path: 'production-orders',
    loadComponent: () =>
      import('./modules/production-orders/production-orders.component').then(
        (m) => m.ProductionOrdersComponent
      ),
  },
  {
    path: 'payments',
    loadComponent: () =>
      import('./modules/payments/payments.component').then(
        (m) => m.PaymentsComponent
      ),
  },
  {
    path: 'user-warehouse-permissions',
    loadComponent: () =>
      import('./modules/user-warehouse-permissions/user-warehouse-permissions.component').then(
        (m) => m.UserWarehousePermissionsComponent
      ),
  },
  {
    path: 'document-sequences',
    loadComponent: () =>
      import('./modules/document-sequences/document-sequences.component').then(
        (m) => m.DocumentSequencesComponent
      ),
  },
  {
    path: 'audit-logs',
    loadComponent: () =>
      import('./modules/audit-logs/audit-logs.component').then(
        (m) => m.AuditLogsComponent
      ),
  },
  {
    path: 'solar-plant-bundles',
    loadComponent: () =>
      import('./modules/solar-plant-bundles/solar-plant-bundles.component').then(
        (m) => m.SolarPlantBundlesComponent
      ),
  },
  {
    path: 'solar-bundle-items',
    loadComponent: () =>
      import('./modules/solar-bundle-items/solar-bundle-items.component').then(
        (m) => m.SolarBundleItemsComponent
      ),
  },
  {
    path: 'service-requests',
    loadComponent: () =>
      import('./modules/service-requests/service-requests.component').then(
        (m) => m.ServiceRequestsComponent
      ),
  },
  {
    path: 'job-cards',
    loadComponent: () =>
      import('./modules/job-cards/job-cards.component').then(
        (m) => m.JobCardsComponent
      ),
  },
  {
    path: 'job-card-materials',
    loadComponent: () =>
      import('./modules/job-card-materials/job-card-materials.component').then(
        (m) => m.JobCardMaterialsComponent
      ),
  },
  {
    path: 'job-card-photos',
    loadComponent: () =>
      import('./modules/job-card-photos/job-card-photos.component').then(
        (m) => m.JobCardPhotosComponent
      ),
  },
  {
    path: 'item-media',
    loadComponent: () =>
      import('./modules/item-media/item-media.component').then(
        (m) => m.ItemMediaComponent
      ),
  },
  {
    path: 'vehicles',
    loadComponent: () =>
      import('./modules/vehicles/vehicles.component').then(
        (m) => m.VehiclesComponent
      ),
  },
  {
    path: 'vehicle-logs',
    loadComponent: () =>
      import('./modules/vehicle-logs/vehicle-logs.component').then(
        (m) => m.VehicleLogsComponent
      ),
  },
  {
    path: 'zoho-sync-logs',
    loadComponent: () =>
      import('./modules/zoho-sync-logs/zoho-sync-logs.component').then(
        (m) => m.ZohoSyncLogsComponent
      ),
  },
  {
    path: 'item-categories',
    loadComponent: () =>
      import('./modules/item-categories/item-categories.component').then(
        (m) => m.ItemCategoriesComponent
      ),
  },
  {
    path: 'campaign',
    loadComponent: () =>
      import('./modules/campaign/campaign.component').then(
        (m) => m.CampaignComponent
      ),
  },
  {
    path: 'campaign-custom-fields',
    loadComponent: () =>
      import('./modules/campaign-custom-fields/campaign-custom-fields.component').then(
        (m) => m.CampaignCustomFieldsComponent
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
    path: 'leads/import',
    loadComponent: () =>
      import('./modules/leads/lead-import/lead-import.component').then((m) => m.LeadImportComponent),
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
    path: 'tasks',
    loadComponent: () =>
      import('./modules/tasks/tasks.component').then((m) => m.TasksComponent),
    children: [
      {
        path: 'add-task',
        loadComponent: () =>
          import('./modules/tasks/create-task/create-task.component').then(
            (m) => m.CreateTaskComponent
          ),
      },
      {
        path: 'add-tasks',
        loadComponent: () =>
          import('./modules/tasks/create-task/create-task.component').then(
            (m) => m.CreateTaskComponent
          ),
      },
    ],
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
    path: 'process-flow',
    loadComponent: () =>
      import('./modules/process-flow/process-flow.component').then(
        (m) => m.ProcessFlowComponent
      ),
  },
  {
    path: 'process-flow/add',
    loadComponent: () =>
      import('./modules/process-flow/add-process-flow/add-process-flow.component').then(
        (m) => m.AddProcessFlowComponent
      ),
  },
  {
    path: 'process-flow/edit/:id',
    loadComponent: () =>
      import('./modules/process-flow/add-process-flow/add-process-flow.component').then(
        (m) => m.AddProcessFlowComponent
      ),
  },
  {
    path: 'documents',
    loadComponent: () =>
      import('./modules/documents/documents.component').then(
        (m) => m.DocumentsComponent
      ),
  },
  {
    path: 'document-category',
    loadComponent: () =>
      import('./modules/document-category/document-category.component').then(
        (m) => m.DocumentCategoryComponent
      ),
  },
  {
    path: 'custom-fields',
    loadComponent: () =>
      import('./modules/custom-fields/custom-fields/custom-fields.component').then(
        (m) => m.CustomFieldsPageComponent
      ),
  },
  {
    path: 'ef-custom-fields',
    loadComponent: () =>
      import('./modules/ef-custom-fields/ef-custom-fields.component').then(
        (m) => m.EfCustomFieldsComponent
      ),
  },
  {
    path: 'chatbot',
    loadComponent: () =>
      import('./modules/chatbot/chatbot.component').then((m) => m.ChatbotComponent),
    children: [
      {
        path: '',
        canActivate: [chatbotAdminGuard],
        loadComponent: () =>
          import('./modules/chatbot/pages/bot-list/bot-list.component').then(
            (m) => m.BotListComponent
          ),
      },
      {
        path: ':id/flow',
        canActivate: [chatbotAdminGuard],
        loadComponent: () =>
          import('./modules/chatbot/pages/flow-editor/flow-editor.component').then(
            (m) => m.FlowEditorComponent
          ),
      },
      {
        path: 'inbox',
        loadComponent: () =>
          import('./modules/chatbot/pages/agent-inbox/agent-inbox.component').then(
            (m) => m.AgentInboxComponent
          ),
      },
      {
        path: 'channels',
        canActivate: [chatbotAdminGuard],
        loadComponent: () =>
          import('./modules/chatbot/pages/channel-setup/channel-setup.component').then(
            (m) => m.ChannelSetupComponent
          ),
      },
      {
        path: 'widgets',
        canActivate: [chatbotAdminGuard],
        loadComponent: () =>
          import('./modules/chatbot/pages/widget-settings/widget-settings.component').then(
            (m) => m.WidgetSettingsComponent
          ),
      },
    ],
  },
  // Friendly aliases matching /chatbots and /chatbots/:id/flow
  { path: 'chatbots', redirectTo: 'chatbot', pathMatch: 'full' },
  { path: 'chatbots/:id/flow', redirectTo: 'chatbot/:id/flow', pathMatch: 'full' },
  { path: 'reports', redirectTo: 'reports/pending', pathMatch: 'full' },
  {
    path: 'reports/pending',
    loadComponent: () =>
      import('./modules/reports/pending-report/pending-report.component').then(
        (m) => m.PendingReportComponent
      ),
  },
  {
    path: 'reports/today',
    loadComponent: () =>
      import('./modules/reports/today-report/today-report.component').then(
        (m) => m.TodayReportComponent
      ),
  },
  {
    path: 'reports/upcoming',
    loadComponent: () =>
      import('./modules/reports/upcoming-report/upcoming-report.component').then(
        (m) => m.UpcomingReportComponent
      ),
  },
  {
    path: 'reports/source',
    loadComponent: () =>
      import('./modules/reports/source-report/source-report.component').then(
        (m) => m.SourceReportComponent
      ),
  },
  {
    path: 'reports/lead-creation',
    loadComponent: () =>
      import('./modules/reports/lead-creation-report/lead-creation-report.component').then(
        (m) => m.LeadCreationReportComponent
      ),
  },
  {
    path: 'reports/status',
    loadComponent: () =>
      import('./modules/reports/status-report/status-report.component').then(
        (m) => m.StatusReportComponent
      ),
  },
  {
    path: 'items',
    loadComponent: () =>
      import('./modules/items/item-management.component').then(
        (m) => m.ItemManagementComponent
      ),
  },
  {
    path: 'goods-receipts',
    loadComponent: () =>
      import('./modules/goods-receipts/goods-receipts.component').then(
        (m) => m.GoodsReceiptsComponent
      ),
  },
  { path: '**', redirectTo: 'company-code' },
];
