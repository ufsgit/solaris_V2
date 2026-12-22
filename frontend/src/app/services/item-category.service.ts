import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ItemCategory, SaveItemCategoryPayload } from '../models/item-category.model';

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
export class ItemCategoryService {
  private readonly api = inject(ApiService);

  getItemCategories(params?: {
    search?: string;
    status?: 'all' | 'active' | 'inactive';
    page?: number;
    limit?: number;
  }): Observable<ApiResponse<ItemCategory[]>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return this.api.get<ApiResponse<ItemCategory[]>>(
      `/web/item-categories${qs ? `?${qs}` : ''}`
    );
  }

  createItemCategory(payload: SaveItemCategoryPayload): Observable<ApiResponse<ItemCategory>> {
    return this.api.post<ApiResponse<ItemCategory>>('/web/item-categories', payload);
  }

  updateItemCategory(
    id: number,
    payload: SaveItemCategoryPayload
  ): Observable<ApiResponse<ItemCategory>> {
    return this.api.put<ApiResponse<ItemCategory>>(`/web/item-categories/${id}`, payload);
  }

  deleteItemCategory(id: number): Observable<ApiResponse<null>> {
    return this.api.delete<ApiResponse<null>>(`/web/item-categories/${id}`);
  }
}
