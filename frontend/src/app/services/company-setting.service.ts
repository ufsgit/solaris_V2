import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { CompanySetting, SaveCompanySettingPayload } from '../models/company-setting.model';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable({ providedIn: 'root' })
export class CompanySettingService {
  private readonly api = inject(ApiService);

  getCompanySettings(params?: {
    search?: string;
    status?: 'all' | 'active' | 'inactive';
    companyId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<CompanySetting[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.companyId) query.set('companyId', String(params.companyId));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<CompanySetting[]>>(
      `/web/company-setting${qs ? `?${qs}` : ''}`
    );
  }

  createCompanySetting(
    payload: SaveCompanySettingPayload
  ): Observable<ApiResponse<CompanySetting>> {
    return this.api.post<ApiResponse<CompanySetting>>('/web/company-setting', payload);
  }

  updateCompanySetting(
    id: number,
    payload: SaveCompanySettingPayload
  ): Observable<ApiResponse<CompanySetting>> {
    return this.api.put<ApiResponse<CompanySetting>>(`/web/company-setting/${id}`, payload);
  }

  deleteCompanySetting(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/company-setting/${id}`);
  }
}
