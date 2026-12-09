import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from './api.service';

export interface CompanySummary {
  companyId: number;
  companyName: string;
  companyCode: string;
  legalName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  gstNumber: string | null;
  logo: string | null;
  isActive: boolean;
  currencyCode: string;
  currencySymbol: string;
  timezone: string;
  gstEnabled: boolean;
  gstType: string;
  currentFyName: string | null;
  fyCount: number;
}

export interface CompanyProfile {
  companyId?: number;
  companyName: string;
  companyCode: string;
  legalName: string;
  email: string;
  phone: string;
  address: string;
  gstNumber: string;
  logo: string;
  isActive: boolean;
}

export interface CompanySettings {
  companyId?: number;
  currencyCode: string;
  currencySymbol: string;
  timezone: string;
  dateFormat: string;
  decimalPlaces: number;
  invoicePrefix: string;
  leadPrefix: string;
  defaultCountryCode: string;
  autoAssignLeads: boolean;
  enableFollowupReminders: boolean;
}

export interface CompanyGstConfig {
  companyId?: number;
  gstEnabled: boolean;
  gstin: string;
  gstType: 'Regular' | 'Composition' | 'Unregistered' | 'SEZ';
  stateName: string;
  stateCode: string;
  defaultCgstRate: number;
  defaultSgstRate: number;
  defaultIgstRate: number;
  hsnSacDefault: string;
  reverseChargeApplicable: boolean;
  eInvoiceEnabled: boolean;
}

export interface CompanyFinancialYear {
  fyId?: number;
  companyId?: number;
  fyName: string;
  fyCode: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  isLocked: boolean;
  isActive: boolean;
}

export interface CompanyDetail {
  company: CompanyProfile;
  settings: CompanySettings;
  gst: CompanyGstConfig;
  financialYears: CompanyFinancialYear[];
}

export interface CompanyPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CompanyStats {
  totalCount: number;
  activeCount: number;
  gstCount: number;
  fyTotalCount: number;
}

export interface PaginatedCompaniesResponse {
  data: CompanySummary[];
  pagination: CompanyPagination;
  stats: CompanyStats;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class CompaniesService {
  private readonly api = inject(ApiService);

  list(search = '', status: 'all' | 'active' | 'inactive' = 'all'): Observable<CompanySummary[]> {
    const params: Record<string, string> = { status };
    if (search.trim()) params['search'] = search.trim();
    return this.api
      .get<ApiResponse<CompanySummary[]>>('/web/companies', params)
      .pipe(map((res) => res.data));
  }

  listPaginated(
    search = '',
    status: 'all' | 'active' | 'inactive' = 'all',
    page = 1,
    limit = 10
  ): Observable<PaginatedCompaniesResponse> {
    const params: Record<string, string> = {
      status,
      page: String(page),
      limit: String(limit),
    };
    if (search.trim()) params['search'] = search.trim();
    return this.api.get<PaginatedCompaniesResponse & { success: boolean }>('/web/companies', params).pipe(
      map((res) => ({
        data: res.data,
        pagination: res.pagination,
        stats: res.stats,
      }))
    );
  }

  getById(id: number): Observable<CompanyDetail> {
    return this.api
      .get<ApiResponse<CompanyDetail>>(`/web/companies/${id}`)
      .pipe(map((res) => res.data));
  }

  create(payload: CompanyProfile): Observable<ApiResponse<CompanyDetail>> {
    return this.api.post<ApiResponse<CompanyDetail>>('/web/companies', payload);
  }

  update(id: number, payload: CompanyProfile): Observable<ApiResponse<CompanyDetail>> {
    return this.api.put<ApiResponse<CompanyDetail>>(`/web/companies/${id}`, payload);
  }

  remove(id: number): Observable<ApiResponse<unknown>> {
    return this.api.delete<ApiResponse<unknown>>(`/web/companies/${id}`);
  }

  saveSettings(id: number, payload: CompanySettings): Observable<ApiResponse<CompanySettings>> {
    return this.api.put<ApiResponse<CompanySettings>>(`/web/companies/${id}/settings`, payload);
  }

  saveGst(id: number, payload: CompanyGstConfig): Observable<ApiResponse<CompanyGstConfig>> {
    return this.api.put<ApiResponse<CompanyGstConfig>>(`/web/companies/${id}/gst`, payload);
  }

  addFinancialYear(
    id: number,
    payload: CompanyFinancialYear
  ): Observable<ApiResponse<CompanyFinancialYear>> {
    return this.api.post<ApiResponse<CompanyFinancialYear>>(
      `/web/companies/${id}/financial-years`,
      payload
    );
  }

  updateFinancialYear(
    id: number,
    fyId: number,
    payload: CompanyFinancialYear
  ): Observable<ApiResponse<CompanyFinancialYear>> {
    return this.api.put<ApiResponse<CompanyFinancialYear>>(
      `/web/companies/${id}/financial-years/${fyId}`,
      payload
    );
  }

  deleteFinancialYear(id: number, fyId: number): Observable<ApiResponse<unknown>> {
    return this.api.delete<ApiResponse<unknown>>(`/web/companies/${id}/financial-years/${fyId}`);
  }
}
