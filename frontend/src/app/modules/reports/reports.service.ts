import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../services/api.service';
import { Lead } from '../leads/lead.model';
import { PaginationMeta } from '../leads/lead.service';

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
    const params: Record<string, string | number> = {
      page,
      limit,
    };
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
}
