export type IntegrationChannel = 'facebook';

export type IntegrationStatus = 'connected' | 'disconnected' | 'error';

export type IntegrationFilter = 'all' | 'connected' | 'disconnected';

export interface IntegrationFieldMapping {
  id: string;
  sourceField: string;
  targetField: string;
  required?: boolean;
}

export interface FacebookLeadForm {
  id: string;
  name: string;
  enabled: boolean;
  leadsCount: number;
}

export interface FacebookIntegrationConfig {
  campaignId: number | null;
  campaignName: string;
  appId: string;
  appSecretMasked: string;
  pageId: string;
  pageName: string;
  pageAccessToken: string;
  autoSyncLeads: boolean;
  defaultDepartmentId: number | null;
  defaultEnquiryForId: number | null;
  defaultStatusId: number | null;
  webhookUrl: string;
  verifyToken: string;
  leadForms: FacebookLeadForm[];
  fieldMappings: IntegrationFieldMapping[];
}

export interface IntegrationCardSummary {
  channel: IntegrationChannel;
  name: string;
  subtitle: string;
  description: string;
  status: IntegrationStatus;
  isActive: boolean;
  lastSyncedAt: string | null;
  leadsCaptured: number;
  errorMessage?: string | null;
}

export interface IntegrationActivityLog {
  id: string;
  channel: IntegrationChannel;
  title: string;
  detail: string;
  timestamp: string;
  status: 'success' | 'warning' | 'info';
}

export interface IntegrationState {
  facebook: {
    summary: IntegrationCardSummary;
    config: FacebookIntegrationConfig;
  };
  activityLogs: IntegrationActivityLog[];
}

export interface RoutingOption {
  id: number;
  name: string;
}

export interface IntegrationRoutingLookups {
  campaigns: RoutingOption[];
  departments: RoutingOption[];
  enquiryFors: RoutingOption[];
  statuses: RoutingOption[];
}
