import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Campaign, SaveCampaignPayload } from '../models/campaign.model';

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
export class CampaignService {
  private readonly api = inject(ApiService);

  getCampaigns(params?: {
    search?: string;
    status?: 'all' | 'active' | 'inactive';
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<Campaign[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<Campaign[]>>(`/web/campaign${qs ? `?${qs}` : ''}`);
  }

  createCampaign(payload: SaveCampaignPayload): Observable<ApiResponse<Campaign>> {
    return this.api.post<ApiResponse<Campaign>>('/web/campaign', payload);
  }

  updateCampaign(campaignId: number, payload: SaveCampaignPayload): Observable<ApiResponse<Campaign>> {
    return this.api.put<ApiResponse<Campaign>>(`/web/campaign/${campaignId}`, payload);
  }

  deleteCampaign(campaignId: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/campaign/${campaignId}`);
  }
}
