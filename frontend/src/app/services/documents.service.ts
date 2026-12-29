import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface DocumentTypeItem {
  [key: string]: unknown;
  id: number;
  name: string;
  categoryId?: number | null;
  categoryName?: string;
  isActive?: number;
}

export interface DocumentsApiResponse<T> {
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

@Injectable({ providedIn: 'root' })
export class DocumentsService {
  private readonly api = inject(ApiService);

  getDocumentTypes(
    search?: string,
    page?: number,
    limit?: number
  ): Observable<DocumentsApiResponse<DocumentTypeItem[]>> {
    const query = new URLSearchParams();
    if (search) query.set('search', search);
    if (page) query.set('page', String(page));
    if (limit) query.set('limit', String(limit));
    const qs = query.toString();
    return this.api.get<DocumentsApiResponse<DocumentTypeItem[]>>(
      `/shared/documents${qs ? '?' + qs : ''}`
    );
  }

  createDocumentType(payload: {
    name: string;
    categoryId?: number | null;
    categoryName?: string;
    isMandatory?: boolean;
  }): Observable<DocumentsApiResponse<DocumentTypeItem>> {
    return this.api.post<DocumentsApiResponse<DocumentTypeItem>>('/shared/documents', payload);
  }

  updateDocumentType(
    id: number,
    payload: { name: string; categoryId?: number | null; categoryName?: string; isMandatory?: boolean }
  ): Observable<DocumentsApiResponse<null>> {
    return this.api.put<DocumentsApiResponse<null>>(`/shared/documents/${id}`, payload);
  }

  deleteDocumentType(id: number): Observable<DocumentsApiResponse<null>> {
    return this.api.delete<DocumentsApiResponse<null>>(`/shared/documents/${id}`);
  }
}
