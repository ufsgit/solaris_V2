import { Injectable, inject, signal } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, tap } from 'rxjs';
import {
  FacebookIntegrationConfig,
  IntegrationChannel,
  IntegrationRoutingLookups,
  IntegrationState,
} from '../models/integration.model';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { CampaignService } from './campaign.service';
import { DepartmentService } from './department.service';
import { EnquiryForService } from './enquiry-for.service';
import { StatusService } from './status.service';

const STORAGE_KEY_PREFIX = 'solaris_integrations_v1';

const FALLBACK_LOOKUPS: IntegrationRoutingLookups = {
  campaigns: [],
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
        campaignId: null,
        campaignName: '',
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
    activityLogs: [
      {
        id: 'log_init_1',
        channel: 'facebook',
        title: 'Facebook Lead Ads ready to connect',
        detail: 'Configure your Meta App ID, Page Token, and Instant Form routing.',
        timestamp: 'Ready',
        status: 'info',
      },
    ],
  };
}

@Injectable({ providedIn: 'root' })
export class IntegrationService {
  private readonly api = inject(ApiService);
  private readonly authService = inject(AuthService);
  private readonly campaignService = inject(CampaignService);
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
      const logs = Array.isArray(parsed.activityLogs)
        ? parsed.activityLogs.filter((log) => log?.channel === 'facebook')
        : fallback.activityLogs;
      return {
        facebook: {
          summary: { ...fallback.facebook.summary, ...parsed.facebook?.summary },
          config: { ...fallback.facebook.config, ...parsed.facebook?.config },
        },
        activityLogs: logs.length ? logs : fallback.activityLogs,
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
    this.api
      .get<{ success: boolean; data: IntegrationState }>('/web/integrations')
      .subscribe({
        next: (res) => {
          if (res?.data) {
            this.persist(res.data);
          }
        },
        error: () => {
          this.state.set(this.loadState());
        },
      });
  }

  loadRoutingLookups(): Observable<IntegrationRoutingLookups> {
    return forkJoin({
      campaigns: this.campaignService.getCampaigns({ status: 'active', limit: 200 }).pipe(
        map((res) =>
          (res.data || []).map((c) => ({ id: c.campaignId, name: c.campaignName }))
        ),
        catchError(() => of(FALLBACK_LOOKUPS.campaigns))
      ),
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
        campaigns: result.campaigns,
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

  loadCampaignCustomFields(
    campaignId: number
  ): Observable<Array<{ fieldName: string; sectionName: string }>> {
    if (!campaignId) {
      return of([]);
    }
    return this.api
      .get<{
        success: boolean;
        data: Array<{ fieldName: string; sectionName: string }>;
      }>('/web/campaign-custom-fields', { campaignId })
      .pipe(
        map((res) => res.data || []),
        catchError(() => of([]))
      );
  }

  saveFacebookConfig(config: FacebookIntegrationConfig): Observable<IntegrationState> {
    return this.api
      .put<{ success: boolean; data: IntegrationState }>('/web/integrations/facebook', config)
      .pipe(
        map((res) => res.data),
        tap((next) => this.persist(next))
      );
  }

  toggleChannelActive(channel: IntegrationChannel): Observable<IntegrationState> {
    return this.api
      .post<{ success: boolean; data: IntegrationState }>(`/web/integrations/${channel}/toggle`, {})
      .pipe(
        map((res) => res.data),
        tap((next) => this.persist(next))
      );
  }

  testConnection(channel: IntegrationChannel): Observable<{ ok: boolean; message: string }> {
    return this.api
      .post<{ success: boolean; ok: boolean; message: string; state?: IntegrationState }>(
        `/web/integrations/${channel}/test`,
        {}
      )
      .pipe(
        tap((res) => {
          if (res.state) {
            this.persist(res.state);
          }
        }),
        map((res) => ({ ok: res.ok, message: res.message }))
      );
  }

  disconnectChannel(channel: IntegrationChannel): Observable<IntegrationState> {
    return this.api
      .post<{ success: boolean; data: IntegrationState }>(
        `/web/integrations/${channel}/disconnect`,
        {}
      )
      .pipe(
        map((res) => res.data),
        tap((next) => this.persist(next))
      );
  }
}
