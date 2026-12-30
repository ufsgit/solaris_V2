import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { JobCard, SaveJobCardPayload } from '../models/job-card.model';

export interface JobCardListResponse {
  data: JobCard[];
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
export class JobCardService {
  constructor(private api: ApiService) {}

  getJobCards(params: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  } = {}): Observable<JobCardListResponse> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.status) query.set('status', params.status);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<JobCardListResponse>(`/web/job-cards${qs ? `?${qs}` : ''}`);
  }

  getJobCardById(id: number): Observable<{ data: JobCard }> {
    return this.api.get<{ data: JobCard }>(`/web/job-cards/${id}`);
  }

  createJobCard(payload: SaveJobCardPayload): Observable<{ data: JobCard; message?: string }> {
    return this.api.post<{ data: JobCard; message?: string }>('/web/job-cards', payload);
  }

  updateJobCard(
    id: number,
    payload: Partial<SaveJobCardPayload>
  ): Observable<{ data: JobCard; message?: string }> {
    return this.api.put<{ data: JobCard; message?: string }>(`/web/job-cards/${id}`, payload);
  }

  deleteJobCard(id: number): Observable<{ message?: string }> {
    return this.api.delete<{ message?: string }>(`/web/job-cards/${id}`);
  }
}
