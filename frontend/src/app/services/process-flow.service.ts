import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface ProcessFlowApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateProcessFlowPayload {
  enquiryForId: number[] | number | null;
  enquiryFor?: Array<{ id: number; name: string }> | string;
  enquiryForName?: string;
  taskTypeId: number | null;
  taskTypeName: string;
  statusId: number | null;
  statusName: string;
  updateInLeadStatus: boolean;
  leadStatusId: number | null;
  leadStatusName: string;
  templateId?: string | null;
  msgTemplateId?: string | null;
  customFields: Array<{
    id: number;
    label: string;
    fieldType: string;
    optionId?: number | null;
    optionName?: string | null;
    value?: string;
    isViewOnly: boolean;
    isEvent: boolean;
    isDataEntry: boolean;
    isMandatory: boolean;
  }>;
  task: {
    branchId: number | null;
    branchName: string;
    departmentId: number | null;
    departmentName: string;
    taskTypeId: number | null;
    taskName: string;
    showUser: boolean;
    userId: number | null;
    userName: string;
  } | null;
  documents: Array<{
    id?: number;
    name: string;
    selected: boolean;
    mandatory: boolean;
  }>;
}

@Injectable({ providedIn: 'root' })
export class ProcessFlowService {
  private readonly api = inject(ApiService);

  getProcessFlows(params?: {
    search?: string;
    enquiryForId?: number | null;
    page?: number;
    limit?: number;
  }): Observable<ProcessFlowApiResponse<any[]>> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.enquiryForId) query.set('enquiryForId', String(params.enquiryForId));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ProcessFlowApiResponse<any[]>>(
      `/web/process-flow${qs ? '?' + qs : ''}`
    );
  }

  getProcessFlowCustomFields(
    page = 1,
    limit = 20
  ): Observable<ProcessFlowApiResponse<any[]>> {
    return this.api.get<ProcessFlowApiResponse<any[]>>(
      `/web/process-flow/custom-fields?page=${page}&limit=${limit}`
    );
  }

  getProcessFlowById(id: number): Observable<ProcessFlowApiResponse<any>> {
    return this.api.get<ProcessFlowApiResponse<any>>(`/web/process-flow/${id}`);
  }

  createProcessFlow(
    payload: CreateProcessFlowPayload
  ): Observable<ProcessFlowApiResponse<{ flowId: number }>> {
    return this.api.post<ProcessFlowApiResponse<{ flowId: number }>>(
      '/web/process-flow',
      payload
    );
  }

  updateProcessFlow(
    id: number,
    payload: CreateProcessFlowPayload
  ): Observable<ProcessFlowApiResponse<{ flowId: number }>> {
    return this.api.put<ProcessFlowApiResponse<{ flowId: number }>>(
      `/web/process-flow/${id}`,
      payload
    );
  }

  deleteProcessFlow(id: number): Observable<ProcessFlowApiResponse<null>> {
    return this.api.delete<ProcessFlowApiResponse<null>>(
      `/web/process-flow/${id}`
    );
  }
}
