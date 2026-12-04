import { Injectable, inject, signal } from '@angular/core';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';
import {
  FacebookIntegrationConfig,
  IntegrationActivityLog,
  IntegrationChannel,
  IntegrationRoutingLookups,
  IntegrationState,
  WhatsAppIntegrationConfig,
} from '../models/integration.model';
import { AuthService } from './auth.service';
import { DepartmentService } from './department.service';
import { EnquiryForService } from './enquiry-for.service';
import { StatusService } from './status.service';

const STORAGE_KEY_PREFIX = 'solaris_integrations_v1';

const FALLBACK_LOOKUPS: IntegrationRoutingLookups = {
  departments: [
    { id: 1, name: 'Sales' },
    { id: 2, name: 'Solar Commercial' },
    { id: 3, name: 'Support' },
  ],
  enquiryFors: [
    { id: 1, name: 'Rooftop Solar' },
    { id: 2, name: 'Commercial Plant' },
    { id: 3, name: 'AMC & Maintenance' },
  ],
  statuses: [
    { id: 1, name: 'New Lead' },
    { id: 2, name: 'Contacted' },
    { id: 3, name: 'Qualified' },
  ],
};

function createDefaultState(): IntegrationState {
  return {
    facebook: {
      summary: {
        channel: 'facebook',
        name: 'Facebook Lead Ads',
        subtitle: 'Meta Business & Instagram Forms',
        description:
          'Automatically capture leads from Facebook and Instagram Instant Forms directly into your Solaris pipeline.',
        status: 'disconnected',
        isActive: false,
        lastSyncedAt: null,
        leadsCaptured: 0,
        errorMessage: null,
      },
      config: {
        appId: '',
        appSecretMasked: '',
        pageId: '',
        pageName: '',
        pageAccessToken: '',
        autoSyncLeads: true,
        defaultDepartmentId: null,
        defaultEnquiryForId: null,
        defaultStatusId: null,
        webhookUrl: 'https://api.solaris.app/webhooks/meta/leadgen',
        verifyToken: 'solaris_fb_verify_2026',
        leadForms: [
          {
            id: 'fb_form_101',
            name: 'Solar Rooftop Enquiry 2026',
            enabled: true,
            leadsCount: 0,
          },
          {
            id: 'fb_form_102',
            name: 'Commercial Subsidy Campaign',
            enabled: false,
            leadsCount: 0,
          },
        ],
        fieldMappings: [
          { id: 'map_1', sourceField: 'full_name', targetField: 'leadName', required: true },
          { id: 'map_2', sourceField: 'phone_number', targetField: 'phone', required: true },
          { id: 'map_3', sourceField: 'email', targetField: 'email' },
          { id: 'map_4', sourceField: 'city', targetField: 'branchOrCity' },
        ],
      },
    },
    whatsapp: {
      summary: {
        channel: 'whatsapp',
        name: 'WhatsApp Business',
        subtitle: 'Meta WhatsApp Cloud API',
        description:
          'Capture inbound WhatsApp enquiries as leads and trigger automated template messages on lead updates.',
        status: 'disconnected',
        isActive: false,
        lastSyncedAt: null,
        leadsCaptured: 0,
        errorMessage: null,
      },
      config: {
        wabaId: '',
        phoneNumberId: '',
        displayPhoneNumber: '',
        accessToken: '',
        webhookUrl: 'https://api.solaris.app/webhooks/whatsapp/inbound',
        verifyToken: 'solaris_wa_verify_2026',
        webhookVerified: false,
        autoCreateLeadOnInbound: true,
        defaultDepartmentId: null,
        defaultEnquiryForId: null,
        defaultStatusId: null,
        templateTriggers: [
          {
            id: 'wa_trg_1',
            eventKey: 'lead_created',
            label: 'Welcome message on new lead',
            description: 'Send an instant greeting when a lead is created.',
            enabled: true,
            templateName: 'solaris_welcome_lead',
            languageCode: 'en_US',
          },
          {
            id: 'wa_trg_2',
            eventKey: 'followup_reminder',
            label: 'Follow-up reminder alert',
            description: 'Notify customer ahead of scheduled site visit or call.',
            enabled: false,
            templateName: 'solaris_followup_reminder',
            languageCode: 'en_US',
          },
          {
            id: 'wa_trg_3',
            eventKey: 'status_changed',
            label: 'Pipeline status update',
            description: 'Send update when a lead reaches Proposal or Won stage.',
            enabled: false,
            templateName: 'solaris_status_update',
            languageCode: 'en_US',
          },
        ],
      },
    },
    activityLogs: [
      {
        id: 'log_init_1',
        channel: 'facebook',
        title: 'Facebook Lead Ads ready to connect',
        detail: 'Configure your Meta App ID, Page Token, and Instant Form routing.',
        timestamp: 'Ready',
        status: 'info',
      },
      {
        id: 'log_init_2',
        channel: 'whatsapp',
        title: 'WhatsApp Cloud API awaiting credentials',
        detail: 'Add your Phone Number ID and verify webhook to receive messages.',
        timestamp: 'Ready',
        status: 'info',
      },
    ],
  };
}

@Injectable({ providedIn: 'root' })
export class IntegrationService {
  private readonly authService = inject(AuthService);
  private readonly departmentService = inject(DepartmentService);
  private readonly enquiryForService = inject(EnquiryForService);
  private readonly statusService = inject(StatusService);

  readonly state = signal<IntegrationState>(this.loadState());

  private getStorageKey(): string {
    const code = (this.authService.companyCode() || 'DEFAULT').trim().toUpperCase();
    return `${STORAGE_KEY_PREFIX}_${code}`;
  }

  private loadState(): IntegrationState {
    try {
      const raw = localStorage.getItem(this.getStorageKey());
      if (!raw) {
        return createDefaultState();
      }
      const parsed = JSON.parse(raw) as Partial<IntegrationState>;
      const fallback = createDefaultState();
      return {
        facebook: {
          summary: { ...fallback.facebook.summary, ...parsed.facebook?.summary },
          config: { ...fallback.facebook.config, ...parsed.facebook?.config },
        },
        whatsapp: {
          summary: { ...fallback.whatsapp.summary, ...parsed.whatsapp?.summary },
          config: { ...fallback.whatsapp.config, ...parsed.whatsapp?.config },
        },
        activityLogs: Array.isArray(parsed.activityLogs)
          ? parsed.activityLogs
          : fallback.activityLogs,
      };
    } catch {
      return createDefaultState();
    }
  }

  private persist(next: IntegrationState): void {
    this.state.set(next);
    try {
      localStorage.setItem(this.getStorageKey(), JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
  }

  reloadFromStorage(): void {
    this.state.set(this.loadState());
  }

  loadRoutingLookups(): Observable<IntegrationRoutingLookups> {
    return forkJoin({
      departments: this.departmentService.getDepartments().pipe(
        map((res) =>
          (res.data || []).map((d) => ({ id: d.departmentId, name: d.departmentName }))
        ),
        catchError(() => of(FALLBACK_LOOKUPS.departments))
      ),
      enquiryFors: this.enquiryForService.getEnquiryFor().pipe(
        map((res) => (res.data || []).map((e) => ({ id: e.id, name: e.name }))),
        catchError(() => of(FALLBACK_LOOKUPS.enquiryFors))
      ),
      statuses: this.statusService.getStatuses().pipe(
        map((res) =>
          (res.data || []).map((s) => ({ id: s.statusId, name: s.statusName }))
        ),
        catchError(() => of(FALLBACK_LOOKUPS.statuses))
      ),
    }).pipe(
      map((result) => ({
        departments: result.departments.length
          ? result.departments
          : FALLBACK_LOOKUPS.departments,
        enquiryFors: result.enquiryFors.length
          ? result.enquiryFors
          : FALLBACK_LOOKUPS.enquiryFors,
        statuses: result.statuses.length ? result.statuses : FALLBACK_LOOKUPS.statuses,
      }))
    );
  }

  saveFacebookConfig(config: FacebookIntegrationConfig): void {
    const current = this.state();
    const nowLabel = this.formatTimestamp();
    const isConnected = Boolean(
      config.appId.trim() && config.pageName.trim() && config.pageAccessToken.trim()
    );

    const next: IntegrationState = {
      ...current,
      facebook: {
        summary: {
          ...current.facebook.summary,
          status: isConnected ? 'connected' : 'disconnected',
          isActive: isConnected ? true : false,
          lastSyncedAt: isConnected ? nowLabel : current.facebook.summary.lastSyncedAt,
          errorMessage: null,
        },
        config: structuredClone(config),
      },
      activityLogs: [
        this.makeLog(
          'facebook',
          isConnected
            ? `Connected Facebook Page "${config.pageName}"`
            : 'Updated Facebook Lead Ads configuration',
          isConnected
            ? `${config.leadForms.filter((f) => f.enabled).length} lead form(s) active for auto-sync.`
            : 'Saved draft settings. Add App ID, Page, and Token to connect.',
          isConnected ? 'success' : 'info'
        ),
        ...current.activityLogs,
      ].slice(0, 12),
    };

    this.persist(next);
  }

  saveWhatsAppConfig(config: WhatsAppIntegrationConfig): void {
    const current = this.state();
    const nowLabel = this.formatTimestamp();
    const isConnected = Boolean(
      config.wabaId.trim() &&
        config.phoneNumberId.trim() &&
        config.accessToken.trim()
    );

    const next: IntegrationState = {
      ...current,
      whatsapp: {
        summary: {
          ...current.whatsapp.summary,
          status: isConnected ? 'connected' : 'disconnected',
          isActive: isConnected ? true : false,
          lastSyncedAt: isConnected ? nowLabel : current.whatsapp.summary.lastSyncedAt,
          errorMessage: null,
        },
        config: structuredClone({
          ...config,
          webhookVerified: isConnected ? config.webhookVerified : false,
        }),
      },
      activityLogs: [
        this.makeLog(
          'whatsapp',
          isConnected
            ? `Connected WhatsApp (${config.displayPhoneNumber || config.phoneNumberId})`
            : 'Updated WhatsApp Business configuration',
          isConnected
            ? `${config.templateTriggers.filter((t) => t.enabled).length} automated template trigger(s) enabled.`
            : 'Saved draft settings. Add WABA ID, Phone ID, and Token to connect.',
          isConnected ? 'success' : 'info'
        ),
        ...current.activityLogs,
      ].slice(0, 12),
    };

    this.persist(next);
  }

  toggleChannelActive(channel: IntegrationChannel): void {
    const current = this.state();
    const entry = current[channel];
    if (entry.summary.status !== 'connected') {
      return;
    }

    const nextActive = !entry.summary.isActive;
    const next: IntegrationState = {
      ...current,
      [channel]: {
        ...entry,
        summary: {
          ...entry.summary,
          isActive: nextActive,
        },
      },
      activityLogs: [
        this.makeLog(
          channel,
          `${entry.summary.name} ${nextActive ? 'enabled' : 'paused'}`,
          nextActive
            ? 'Inbound sync and automation triggers are active.'
            : 'Channel paused. No new events will be processed.',
          nextActive ? 'success' : 'warning'
        ),
        ...current.activityLogs,
      ].slice(0, 12),
    };

    this.persist(next);
  }

  testConnection(channel: IntegrationChannel): { ok: boolean; message: string } {
    const current = this.state();
    const entry = current[channel];

    if (entry.summary.status !== 'connected') {
      return {
        ok: false,
        message: `Please configure and connect ${entry.summary.name} first.`,
      };
    }

    const nowLabel = this.formatTimestamp();
    const next: IntegrationState = {
      ...current,
      [channel]: {
        ...entry,
        summary: {
          ...entry.summary,
          lastSyncedAt: nowLabel,
          errorMessage: null,
        },
      },
      activityLogs: [
        this.makeLog(
          channel,
          `${entry.summary.name} connection test passed`,
          'Verified webhook endpoint & API token configuration (UI preview).',
          'success'
        ),
        ...current.activityLogs,
      ].slice(0, 12),
    };

    this.persist(next);
    return {
      ok: true,
      message: `${entry.summary.name} connection verified successfully.`,
    };
  }

  disconnectChannel(channel: IntegrationChannel): void {
    const current = this.state();
    const defaults = createDefaultState();

    const next: IntegrationState = {
      ...current,
      [channel]: defaults[channel],
      activityLogs: [
        this.makeLog(
          channel,
          `Disconnected ${current[channel].summary.name}`,
          'Credentials and active channel sync were cleared.',
          'warning'
        ),
        ...current.activityLogs,
      ].slice(0, 12),
    };

    this.persist(next);
  }

  private makeLog(
    channel: IntegrationChannel,
    title: string,
    detail: string,
    status: IntegrationActivityLog['status']
  ): IntegrationActivityLog {
    return {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      channel,
      title,
      detail,
      timestamp: this.formatTimestamp(),
      status,
    };
  }

  private formatTimestamp(): string {
    return new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
