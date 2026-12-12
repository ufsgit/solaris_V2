import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface EnquiryFor {
  id: number;
  name: string;
  isDefault: boolean;
  isActive: boolean;
}

export interface EnquiryForPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: EnquiryForPagination;
}

@Injectable({ providedIn: 'root' })
export class EnquiryForService {
  private readonly api = inject(ApiService);

  getEnquiryFor(params?: {
    page?: number;
    limit?: number;
    search?: string;
    isDefault?: boolean | null;
  }): Observable<ApiResponse<EnquiryFor[]>> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.search) query.set('search', params.search);
    if (params?.isDefault === true) query.set('isDefault', '1');
    if (params?.isDefault === false) query.set('isDefault', '0');
    const qs = query.toString();
    return this.api.get<ApiResponse<EnquiryFor[]>>(
      qs ? `/web/enquiry-for?${qs}` : '/web/enquiry-for'
    );
  }

  createEnquiryFor(
    name: string,
    isActive: boolean,
    isDefault = false
  ): Observable<ApiResponse<EnquiryFor>> {
    return this.api.post<ApiResponse<EnquiryFor>>('/web/enquiry-for', {
      name,
      isActive,
      isDefault,
    });
  }

  updateEnquiryFor(
    id: number,
    name: string,
    isActive: boolean,
    isDefault = false
  ): Observable<ApiResponse<EnquiryFor>> {
    return this.api.put<ApiResponse<EnquiryFor>>(`/web/enquiry-for/${id}`, {
      name,
      isActive,
      isDefault,
    });
  }

  deleteEnquiryFor(
    id: number
  ): Observable<{ success: boolean; message?: string }> {
    return this.api.delete<{ success: boolean; message?: string }>(
      `/web/enquiry-for/${id}`
    );
  }
}
