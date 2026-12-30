import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  JobCardMaterial,
  SaveJobCardMaterialPayload,
} from '../models/job-card-material.model';

export interface JobCardMaterialListResponse {
  data: JobCardMaterial[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable({
  providedIn: 'root',
})
export class JobCardMaterialService {
  constructor(private api: ApiService) {}

  getJobCardMaterials(params: {
    search?: string;
    active?: string;
    jobCardId?: number | string;
    itemId?: number | string;
    page?: number;
    limit?: number;
  } = {}): Observable<JobCardMaterialListResponse> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.active && params.active !== 'all') query.set('active', params.active);
    if (params.jobCardId) query.set('jobCardId', String(params.jobCardId));
    if (params.itemId) query.set('itemId', String(params.itemId));
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<JobCardMaterialListResponse>(
      `/web/job-card-materials${qs ? `?${qs}` : ''}`
    );
  }

  getJobCardMaterialById(id: number): Observable<{ data: JobCardMaterial }> {
    return this.api.get<{ data: JobCardMaterial }>(`/web/job-card-materials/${id}`);
  }

  createJobCardMaterial(
    payload: SaveJobCardMaterialPayload
  ): Observable<{ data: JobCardMaterial; message?: string }> {
    return this.api.post<{ data: JobCardMaterial; message?: string }>(
      '/web/job-card-materials',
      payload
    );
  }

  updateJobCardMaterial(
    id: number,
    payload: Partial<SaveJobCardMaterialPayload>
  ): Observable<{ data: JobCardMaterial; message?: string }> {
    return this.api.put<{ data: JobCardMaterial; message?: string }>(
      `/web/job-card-materials/${id}`,
      payload
    );
  }

  deleteJobCardMaterial(id: number): Observable<{ message?: string }> {
    return this.api.delete<{ message?: string }>(`/web/job-card-materials/${id}`);
  }
}
