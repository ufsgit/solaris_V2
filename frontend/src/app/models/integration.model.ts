export type IntegrationChannel = 'facebook' | 'whatsapp';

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

export interface WhatsAppTemplateTrigger {
  id: string;
  eventKey: 'lead_created' | 'followup_reminder' | 'status_changed';
  label: string;
  description: string;
  enabled: boolean;
  templateName: string;
  languageCode: string;
}

export interface WhatsAppIntegrationConfig {
  wabaId: string;
  phoneNumberId: string;
  displayPhoneNumber: string;
  accessToken: string;
  webhookUrl: string;
  verifyToken: string;
  webhookVerified: boolean;
  autoCreateLeadOnInbound: boolean;
  defaultDepartmentId: number | null;
  defaultEnquiryForId: number | null;
  defaultStatusId: number | null;
  templateTriggers: WhatsAppTemplateTrigger[];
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
  whatsapp: {
    summary: IntegrationCardSummary;
    config: WhatsAppIntegrationConfig;
  };
  activityLogs: IntegrationActivityLog[];
}

export interface RoutingOption {
  id: number;
  name: string;
}

export interface IntegrationRoutingLookups {
  departments: RoutingOption[];
  enquiryFors: RoutingOption[];
  statuses: RoutingOption[];
}
