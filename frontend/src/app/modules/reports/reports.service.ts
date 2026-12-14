import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../services/api.service';
import { Lead } from '../leads/lead.model';
import { PaginationMeta } from '../leads/lead.service';
import {
  DrilldownDimension,
  DrilldownLeadsResponse,
  LeadCreationAnalyticsResponse,
  ReportPeriod,
  SourceAnalyticsResponse,
  StatusAnalyticsResponse,
} from './reports.models';

export type FollowupReportType = 'pending' | 'today' | 'upcoming';

export interface FollowupReportQuery {
  type: FollowupReportType;
  page?: number;
  limit?: number;
  search?: string;
}

export interface FollowupReportResult {
  items: Lead[];
  pagination: PaginationMeta;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  pagination?: PaginationMeta;
}

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private readonly api = inject(ApiService);

  getFollowupReport(query: FollowupReportQuery): Observable<FollowupReportResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 15;
    const params: Record<string, string | number> = { page, limit };
    if (query.search?.trim()) {
      params['search'] = query.search.trim();
    }

    return this.api.get<ApiResponse<Lead[]>>(`/web/reports/${query.type}`, params).pipe(
      map((res) => {
        const items = res.data ?? [];
        const pagination: PaginationMeta = res.pagination ?? {
          page,
          limit,
          total: items.length,
          totalPages: 1,
        };
        return { items, pagination };
      })
    );
  }

  getSourceAnalytics(query: {
    period?: ReportPeriod;
    fromDate?: string;
    toDate?: string;
    search?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }): Observable<SourceAnalyticsResponse> {
    const params: Record<string, string | number> = {
      period: query.period ?? 'all',
      page: query.page ?? 1,
      limit: query.limit ?? 6,
      sort: query.sort ?? 'volume',
    };
    if (query.fromDate) params['fromDate'] = query.fromDate;
    if (query.toDate) params['toDate'] = query.toDate;
    if (query.search?.trim()) params['search'] = query.search.trim();

    return this.api
      .get<ApiResponse<SourceAnalyticsResponse>>('/web/reports/source-analytics', params)
      .pipe(map((res) => res.data));
  }

  getLeadCreationAnalytics(query: {
    period?: ReportPeriod;
    fromDate?: string;
    toDate?: string;
    search?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }): Observable<LeadCreationAnalyticsResponse> {
    const params: Record<string, string | number> = {
      period: query.period ?? 'all',
      page: query.page ?? 1,
      limit: query.limit ?? 6,
      sort: query.sort ?? 'created',
    };
    if (query.fromDate) params['fromDate'] = query.fromDate;
    if (query.toDate) params['toDate'] = query.toDate;
    if (query.search?.trim()) params['search'] = query.search.trim();

    return this.api
      .get<ApiResponse<LeadCreationAnalyticsResponse>>('/web/reports/lead-creation-analytics', params)
      .pipe(map((res) => res.data));
  }

  getStatusAnalytics(query: {
    period?: ReportPeriod;
    fromDate?: string;
    toDate?: string;
    statusType?: string;
    viewInId?: number | null;
    search?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }): Observable<StatusAnalyticsResponse> {
    const params: Record<string, string | number> = {
      period: query.period ?? 'all',
      page: query.page ?? 1,
      limit: query.limit ?? 6,
      sort: query.sort ?? 'volume',
      statusType: query.statusType ?? 'all',
    };
    if (query.fromDate) params['fromDate'] = query.fromDate;
    if (query.toDate) params['toDate'] = query.toDate;
    if (query.viewInId) params['viewInId'] = query.viewInId;
    if (query.search?.trim()) params['search'] = query.search.trim();

    return this.api
      .get<ApiResponse<StatusAnalyticsResponse>>('/web/reports/status-analytics', params)
      .pipe(map((res) => res.data));
  }

  getDrilldownLeads(query: {
    dimension: DrilldownDimension;
    value: string;
    period?: ReportPeriod;
    fromDate?: string;
    toDate?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Observable<DrilldownLeadsResponse> {
    const params: Record<string, string | number> = {
      dimension: query.dimension,
      value: query.value,
      period: query.period ?? 'all',
      page: query.page ?? 1,
      limit: query.limit ?? 8,
    };
    if (query.fromDate) params['fromDate'] = query.fromDate;
    if (query.toDate) params['toDate'] = query.toDate;
    if (query.search?.trim()) params['search'] = query.search.trim();

    return this.api
      .get<ApiResponse<DrilldownLeadsResponse>>('/web/reports/drilldown-leads', params)
      .pipe(map((res) => res.data));
  }
}
