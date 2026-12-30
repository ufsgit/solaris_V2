import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  SaveServiceRequestPayload,
  ServiceRequest,
} from '../models/service-request.model';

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
export class ServiceRequestService {
  private readonly api = inject(ApiService);

  getServiceRequests(params?: {
    search?: string;
    status?: string;
    active?: 'all' | 'active' | 'inactive';
    companyId?: number | null;
    customerId?: number | null;
    assignedTechId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<ServiceRequest[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'ALL') query.set('status', params.status);
    if (params?.active && params.active !== 'all') query.set('active', params.active);
    if (params?.companyId) query.set('companyId', String(params.companyId));
    if (params?.customerId) query.set('customerId', String(params.customerId));
    if (params?.assignedTechId) query.set('assignedTechId', String(params.assignedTechId));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<ServiceRequest[]>>(
      `/web/service-requests${qs ? `?${qs}` : ''}`
    );
  }

  createServiceRequest(
    payload: SaveServiceRequestPayload
  ): Observable<ApiResponse<ServiceRequest>> {
    return this.api.post<ApiResponse<ServiceRequest>>('/web/service-requests', payload);
  }

  updateServiceRequest(
    id: number,
    payload: SaveServiceRequestPayload
  ): Observable<ApiResponse<ServiceRequest>> {
    return this.api.put<ApiResponse<ServiceRequest>>(`/web/service-requests/${id}`, payload);
  }

  deleteServiceRequest(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/service-requests/${id}`);
  }
}
