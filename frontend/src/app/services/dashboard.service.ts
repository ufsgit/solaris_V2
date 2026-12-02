import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from './api.service';

export type DashboardPeriod = '7d' | '30d' | '90d' | 'all';

export interface DashboardKpis {
  totalLeads: number;
  activeLeads: number;
  wonLeads: number;
  lostLeads: number;
  winRate: number;
  followEnabledLeads: number;
  overdueLeads: number;
  avgFollowupsPerLead: number;
  sumLeadFollowupCount: number;
  totalFollowups: number;
  todayFollowups: number;
  upcomingFollowups: number;
  remindersSent: number;
  transferredFollowups: number;
  totalStatuses: number;
  activeStatuses: number;
  followStatuses: number;
  transferStatuses: number;
  totalStatusTypes: number;
  totalViewTypes: number;
}

export interface DashboardStatusItem {
  statusId: number;
  statusName: string;
  color: string;
  sequence: number;
  isFollow: boolean;
  isTransfer: boolean;
  transDepartmentName: string | null;
  statusTypeId: number | null;
  statusTypeName: string | null;
  viewInId: number;
  viewInName: string;
  isActive: boolean;
  leadCount: number;
  followupCount: number;
}

export interface DashboardStatusTypeItem {
  statusTypeId: number;
  statusTypeName: string;
  statusCount: number;
  leadCount: number;
  followupCount: number;
}

export interface DashboardViewTypeItem {
  viewInId: number;
  viewInName: string;
  statusCount: number;
  leadCount: number;
  followupCount: number;
}

export interface DashboardTimelinePoint {
  key: string;
  label: string;
  leads: number;
  followups: number;
  won: number;
  lost: number;
}

export interface DashboardNamedCount {
  name: string;
  leadCount: number;
  wonCount?: number;
  followupCount?: number;
}

export interface DashboardFollowupActivity {
  followUpId: number;
  leadId: number;
  leadName: string;
  phone: string | null;
  entryDateTime: string;
  nextFollowUpDate: string | null;
  byUserName: string | null;
  toUserName: string | null;
  statusName: string;
  color: string;
  statusTypeName: string | null;
  branchName: string | null;
  departmentName: string | null;
  remarks: string | null;
  reminderSent: boolean;
  transferStatusName: string | null;
}

export interface DashboardSummary {
  period: DashboardPeriod;
  granularity: 'day' | 'week' | 'month';
  kpis: DashboardKpis;
  statuses: DashboardStatusItem[];
  statusTypes: DashboardStatusTypeItem[];
  viewTypes: DashboardViewTypeItem[];
  timeline: DashboardTimelinePoint[];
  priorities: DashboardNamedCount[];
  branches: DashboardNamedCount[];
  assignees: DashboardNamedCount[];
  recentFollowups: DashboardFollowupActivity[];
}

interface DashboardApiResponse {
  success: boolean;
  message?: string;
  data: DashboardSummary;
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly api = inject(ApiService);

  getSummary(options: {
    period: DashboardPeriod;
    search?: string;
    viewInId?: number | null;
  }): Observable<DashboardSummary> {
    const params: Record<string, string | number | boolean> = {
      period: options.period,
    };
    if (options.search?.trim()) {
      params['search'] = options.search.trim();
    }
    if (options.viewInId !== null && options.viewInId !== undefined) {
      params['viewInId'] = options.viewInId;
    }

    return this.api
      .get<DashboardApiResponse>('/web/dashboard/summary', params)
      .pipe(map((res) => res.data));
  }
}
