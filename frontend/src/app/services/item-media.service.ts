import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ItemMedia, SaveItemMediaPayload } from '../models/item-media.model';

export interface ItemMediaListResponse {
  data: ItemMedia[];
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
export class ItemMediaService {
  constructor(private api: ApiService) {}

  getItemMedia(params: {
    search?: string;
    mediaType?: string;
    active?: string;
    itemId?: number | string;
    page?: number;
    limit?: number;
  } = {}): Observable<ItemMediaListResponse> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.mediaType && params.mediaType !== 'ALL') query.set('mediaType', params.mediaType);
    if (params.active && params.active !== 'all') query.set('active', params.active);
    if (params.itemId) query.set('itemId', String(params.itemId));
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ItemMediaListResponse>(`/web/item-media${qs ? `?${qs}` : ''}`);
  }

  getItemMediaById(id: number): Observable<{ data: ItemMedia }> {
    return this.api.get<{ data: ItemMedia }>(`/web/item-media/${id}`);
  }

  createItemMedia(
    payload: SaveItemMediaPayload
  ): Observable<{ data: ItemMedia; message?: string }> {
    return this.api.post<{ data: ItemMedia; message?: string }>('/web/item-media', payload);
  }

  updateItemMedia(
    id: number,
    payload: Partial<SaveItemMediaPayload>
  ): Observable<{ data: ItemMedia; message?: string }> {
    return this.api.put<{ data: ItemMedia; message?: string }>(
      `/web/item-media/${id}`,
      payload
    );
  }

  deleteItemMedia(id: number): Observable<{ message?: string }> {
    return this.api.delete<{ message?: string }>(`/web/item-media/${id}`);
  }
}
