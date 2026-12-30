import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  JobCardPhoto,
  SaveJobCardPhotoPayload,
} from '../models/job-card-photo.model';

export interface JobCardPhotoListResponse {
  data: JobCardPhoto[];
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
export class JobCardPhotoService {
  constructor(private api: ApiService) {}

  getJobCardPhotos(params: {
    search?: string;
    active?: string;
    jobCardId?: number | string;
    page?: number;
    limit?: number;
  } = {}): Observable<JobCardPhotoListResponse> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.active && params.active !== 'all') query.set('active', params.active);
    if (params.jobCardId) query.set('jobCardId', String(params.jobCardId));
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<JobCardPhotoListResponse>(
      `/web/job-card-photos${qs ? `?${qs}` : ''}`
    );
  }

  getJobCardPhotoById(id: number): Observable<{ data: JobCardPhoto }> {
    return this.api.get<{ data: JobCardPhoto }>(`/web/job-card-photos/${id}`);
  }

  createJobCardPhoto(
    payload: SaveJobCardPhotoPayload
  ): Observable<{ data: JobCardPhoto; message?: string }> {
    return this.api.post<{ data: JobCardPhoto; message?: string }>(
      '/web/job-card-photos',
      payload
    );
  }

  updateJobCardPhoto(
    id: number,
    payload: Partial<SaveJobCardPhotoPayload>
  ): Observable<{ data: JobCardPhoto; message?: string }> {
    return this.api.put<{ data: JobCardPhoto; message?: string }>(
      `/web/job-card-photos/${id}`,
      payload
    );
  }

  deleteJobCardPhoto(id: number): Observable<{ message?: string }> {
    return this.api.delete<{ message?: string }>(`/web/job-card-photos/${id}`);
  }
}
